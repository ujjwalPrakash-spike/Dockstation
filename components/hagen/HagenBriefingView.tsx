"use client";

import {
  Eye,
  EyeOff,
  Loader2,
  Play,
  RefreshCw,
  RotateCcw,
  Send,
  XCircle,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { HagenPlanReview } from "@/components/hagen/HagenPlanReview";
import { AppShell } from "@/components/shell/AppShell";
import {
  ApiError,
  approveHagenProposal,
  cancelHagenRun,
  createHagenRun,
  getHagenRun,
  getWeeklyReview,
  resumeHagenRun,
  undoHagenRun,
  type HagenRunStatusResponse,
  type WeeklyReviewResponse,
} from "@/lib/api";
import { formatIsoDate } from "@/lib/format";
import { useFocusRevalidation } from "@/lib/useFocusRevalidation";

const STORAGE_RUN_KEY = "dockstation.activeHagenRunId";
const TERMINAL_STATUSES = new Set(["completed", "cancelled", "failed"]);

function verdictBadge(verdict: string): string {
  return verdict.replace(/_/g, " ");
}

export function HagenBriefingView() {
  const { signOut, markExpired } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlRunId = searchParams.get("runId");

  const [signingOut, setSigningOut] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [review, setReview] = useState<WeeklyReviewResponse | null>(null);
  const [loadingReview, setLoadingReview] = useState(true);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const [promptText, setPromptText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [undoing, setUndoing] = useState(false);
  const [approvingSelection, setApprovingSelection] = useState(false);
  const [selectionNotice, setSelectionNotice] = useState<string | null>(null);
  const selectionKeyRef = useRef<string | null>(null);
  const [runState, setRunState] = useState<HagenRunStatusResponse | null>(null);
  const [activeRunId, setActiveRunId] = useState<string | null>(() => {
    if (urlRunId) return urlRunId;
    if (typeof window !== "undefined") {
      return window.localStorage.getItem(STORAGE_RUN_KEY);
    }
    return null;
  });

  const clientRequestIdRef = useRef<string>(crypto.randomUUID());
  const requestSeqRef = useRef(0);
  const privacyRef = useRef(privacy);
  useEffect(() => {
    privacyRef.current = privacy;
  }, [privacy]);

  const loadWeeklyReview = useCallback(
    async (options?: { silent?: boolean; privacyFlag?: boolean }) => {
      const silent = options?.silent ?? false;
      const priv = options?.privacyFlag ?? privacy;
      const seq = ++requestSeqRef.current;
      const isStale = () =>
        seq !== requestSeqRef.current || priv !== privacyRef.current;

      if (!silent) {
        setLoadingReview(true);
        setReviewError(null);
      }
      try {
        const res = await getWeeklyReview(priv);
        if (isStale()) return;
        setReview(res);
        setReviewError(null);
      } catch (err) {
        if (isStale()) return;
        if (err instanceof ApiError && err.code === "unauthorized") {
          markExpired();
          return;
        }
        setReviewError(
          err instanceof Error
            ? err.message
            : "Unable to load Weekly Review.",
        );
      } finally {
        if (!isStale()) {
          setLoadingReview(false);
        }
      }
    },
    [markExpired, privacy],
  );

  useEffect(() => {
    const id = setTimeout(() => {
      void loadWeeklyReview({ silent: false, privacyFlag: privacy });
    }, 0);
    return () => clearTimeout(id);
  }, [loadWeeklyReview, privacy]);

  useFocusRevalidation(() => {
    void loadWeeklyReview({ silent: true, privacyFlag: privacy });
  }, true);

  const fetchRunById = useCallback(
    async (runId: string) => {
      try {
        const res = await getHagenRun(runId);
        setRunState(res);
        return res;
      } catch (err) {
        if (err instanceof ApiError && err.code === "unauthorized") {
          markExpired();
          return null;
        }
        if (err instanceof ApiError && err.status === 404) {
          if (typeof window !== "undefined") {
            window.localStorage.removeItem(STORAGE_RUN_KEY);
          }
          setActiveRunId(null);
          setRunState(null);
          return null;
        }
        setSubmitError(
          err instanceof Error ? err.message : "Failed to fetch Hagen run.",
        );
        return null;
      }
    },
    [markExpired],
  );

  // Smart polling respecting server-provided nextRetryAt
  useEffect(() => {
    if (!activeRunId) return;
    let cancelled = false;
    let timerId: ReturnType<typeof setTimeout> | null = null;

    async function pollOnce() {
      if (cancelled || !activeRunId) return;
      const res = await fetchRunById(activeRunId);
      if (cancelled || !res) return;

      const status = res.run.status;
      if (TERMINAL_STATUSES.has(status) || status === "paused_credential") {
        return;
      }

      let delayMs = 1500;
      if (status === "retry_wait" && res.run.nextRetryAt) {
        const targetMs = new Date(res.run.nextRetryAt).getTime() - Date.now();
        delayMs = Math.max(1200, Math.min(30000, targetMs + 250));
      }
      timerId = setTimeout(() => {
        void pollOnce();
      }, delayMs);
    }

    void pollOnce();
    return () => {
      cancelled = true;
      if (timerId) clearTimeout(timerId);
    };
  }, [activeRunId, fetchRunById]);

  function activateRun(runId: string) {
    setActiveRunId(runId);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_RUN_KEY, runId);
    }
    router.replace(`/hagen?runId=${encodeURIComponent(runId)}`, {
      scroll: false,
    });
  }

  async function submitRunRequest(text: string, parentRunId?: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await createHagenRun({
        trigger: "free_text",
        originalRequest: trimmed,
        parentRunId,
        clientRequestId: clientRequestIdRef.current,
      });
      clientRequestIdRef.current = crypto.randomUUID();
      setRunState(res);
      activateRun(res.run.id);
    } catch (err) {
      if (err instanceof ApiError && err.code === "unauthorized") {
        markExpired();
        return;
      }
      // Keep clientRequestIdRef intact so retry reuses the same key
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Unable to submit request. Retry keeps your request safe.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const parentId = runState?.run.id ?? activeRunId ?? undefined;
    setSelectionNotice(null);
    selectionKeyRef.current = null;
    await submitRunRequest(promptText, parentId);
  }

  function handleNewTopic() {
    setActiveRunId(null);
    setRunState(null);
    setSubmitError(null);
    setSelectionNotice(null);
    selectionKeyRef.current = null;
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(STORAGE_RUN_KEY);
    }
    router.replace("/hagen", { scroll: false });
  }

  async function handleUndoCompletion() {
    if (!run?.id || undoing) return;
    setUndoing(true);
    setSubmitError(null);
    try {
      const res = await undoHagenRun(run.id);
      setRunState(res);
      await loadWeeklyReview({ silent: true, privacyFlag: privacy });
    } catch (err) {
      if (err instanceof ApiError && err.code === "unauthorized") {
        markExpired();
        return;
      }
      setSubmitError(
        err instanceof Error ? err.message : "Unable to undo completion.",
      );
    } finally {
      setUndoing(false);
    }
  }

  async function handleApproveSelectedPreview() {
    const preview = validated?.selectedOptionPreview;
    if (!preview || approvingSelection) return;
    if (!selectionKeyRef.current) {
      selectionKeyRef.current = `${preview.proposalId}:${preview.optionId}:${crypto.randomUUID()}`;
    }
    setApprovingSelection(true);
    setSubmitError(null);
    setSelectionNotice(null);
    try {
      await approveHagenProposal(preview.proposalId, {
        optionId: preview.optionId,
        idempotencyKey: selectionKeyRef.current,
        approvalReason: preview.label,
      });
      setSelectionNotice(
        `Approved: ${preview.label}. Calendar and Weekly Review refreshed.`,
      );
      await loadWeeklyReview({ silent: true, privacyFlag: privacy });
      if (activeRunId) await fetchRunById(activeRunId);
    } catch (err) {
      if (err instanceof ApiError && err.code === "unauthorized") {
        markExpired();
        return;
      }
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Unable to apply selected proposal option.",
      );
    } finally {
      setApprovingSelection(false);
    }
  }

  async function handleCancelRun() {
    if (!activeRunId) return;
    try {
      const res = await cancelHagenRun(activeRunId);
      setRunState(res);
    } catch (err) {
      if (err instanceof ApiError && err.code === "unauthorized") {
        markExpired();
        return;
      }
      setSubmitError(
        err instanceof Error ? err.message : "Unable to cancel run.",
      );
    }
  }

  async function handleResumeRun() {
    if (!activeRunId) return;
    try {
      const res = await resumeHagenRun(activeRunId);
      setRunState(res);
      activateRun(res.run.id);
    } catch (err) {
      if (err instanceof ApiError && err.code === "unauthorized") {
        markExpired();
        return;
      }
      setSubmitError(
        err instanceof Error ? err.message : "Unable to resume run.",
      );
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
    }
  }

  const run = runState?.run ?? null;
  const proposal = runState?.proposals?.[0] ?? null;
  const validated = run?.validatedOutput ?? null;

  return (
    <AppShell
      dateLabel={
        review?.asOfDate ? formatIsoDate(review.asOfDate) : "Mon, 7 Dec"
      }
      onSignOut={handleSignOut}
      signingOut={signingOut}
    >
      {/* Header & Controls */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center pb-6 border-b border-outline-variant">
        <div className="lg:col-span-8 flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2 text-[12px] text-on-surface-variant">
            <span>Weekly Briefing &amp; Ask Hagen</span>
            {review && (
              <>
                <span>
                  · Calculated {new Date(review.calculatedAt).toLocaleString()}
                </span>
                <span>
                  · {review.cached ? "Cached briefing" : "Fresh calculation"}
                </span>
                {review.proseStatus === "deterministic_only" && (
                  <span>· Deterministic facts active</span>
                )}
              </>
            )}
          </div>
          <h1 className="font-display text-[36px] leading-[1.08] lg:text-[46px] text-on-surface">
            How am I doing across my three goals?
          </h1>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              aria-pressed={privacy}
              onClick={() => setPrivacy((p) => !p)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded border text-[12px] font-medium ${
                privacy
                  ? "bg-surface-container border-primary text-on-surface"
                  : "border-outline-variant text-on-surface-variant"
              }`}
            >
              {privacy ? (
                <EyeOff className="size-3.5" aria-hidden="true" />
              ) : (
                <Eye className="size-3.5" aria-hidden="true" />
              )}
              <span>{privacy ? "Privacy on" : "Privacy off"}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                void loadWeeklyReview({ silent: false, privacyFlag: privacy })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-outline-variant text-[12px] font-medium text-on-surface-variant hover:text-on-surface"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              <span>Refresh briefing</span>
            </button>
          </div>
        </div>

        <div className="hidden lg:flex lg:col-span-4 justify-end">
          <Image
            src="/art/planners-desk.svg"
            alt="Engraved planner desk with weekly diary and compass"
            width={320}
            height={190}
            priority
            className="w-full max-w-[260px] h-auto"
          />
        </div>
      </section>

      {/* THREE GOAL VERDICTS + WEEKLY REVIEW FACTS */}
      {loadingReview ? (
        <p className="py-4 text-[14px] text-on-surface-variant">
          Loading Weekly Review...
        </p>
      ) : reviewError ? (
        <div className="rounded border border-outline-variant bg-surface-container p-4 flex items-center justify-between gap-4">
          <p className="text-[13px] text-on-surface">{reviewError}</p>
          <button
            type="button"
            onClick={() =>
              void loadWeeklyReview({ silent: false, privacyFlag: privacy })
            }
            className="px-3 py-1.5 rounded border border-outline-variant bg-surface text-[12px] font-medium"
          >
            Retry
          </button>
        </div>
      ) : review ? (
        <section
          aria-label="Weekly Review verdicts"
          className="flex flex-col gap-4 pb-6 border-b border-outline-variant"
        >
          <div className="divide-y divide-outline-variant border-t border-b border-outline-variant">
            {/* CE Verdict */}
            <div className="py-3.5 grid grid-cols-1 md:grid-cols-12 gap-2 items-baseline">
              <div className="md:col-span-4 flex items-center gap-2">
                <Link
                  href="/ce"
                  className="font-display text-[22px] text-on-surface hover:underline"
                >
                  CE Prep
                </Link>
                <span className="px-2 py-0.5 rounded bg-surface-container text-[11px] font-medium text-on-surface capitalize">
                  {verdictBadge(review.ce.verdict)}
                </span>
              </div>
              <div className="md:col-span-5 text-[13px] text-on-surface tabular-nums">
                {review.ce.chapterProgress.firstPassCompleted}/
                {review.ce.chapterProgress.totalChapters} chapters first pass ·
                Syllabus forecast{" "}
                {formatIsoDate(review.ce.forecastSyllabusFinish)}
              </div>
              <div className="md:col-span-3 md:text-right text-[12px] text-on-surface-variant tabular-nums">
                Protected target {formatIsoDate(review.ce.protectedTargetDate)} ·{" "}
                {review.ce.revisionRunwayDays ?? 0}d runway
              </div>
            </div>

            {/* Placement Verdict */}
            <div className="py-3.5 grid grid-cols-1 md:grid-cols-12 gap-2 items-baseline">
              <div className="md:col-span-4 flex items-center gap-2">
                <Link
                  href="/placement"
                  className="font-display text-[22px] text-on-surface hover:underline"
                >
                  Placement Prep
                </Link>
                <span className="px-2 py-0.5 rounded bg-surface-container text-[11px] font-medium text-on-surface capitalize">
                  {verdictBadge(review.placement.verdict)}
                </span>
              </div>
              <div className="md:col-span-5 text-[13px] text-on-surface tabular-nums">
                {review.placement.uniqueSolvedCount}/
                {review.placement.totalProblems} unique solves ·{" "}
                {review.placement.recentPacePerWeek}/wk vs{" "}
                {review.placement.requiredPacePerWeek}/wk needed
              </div>
              <div className="md:col-span-3 md:text-right text-[12px] text-on-surface-variant tabular-nums">
                {review.placement.estimatedFinishDate
                  ? `Projected ${formatIsoDate(review.placement.estimatedFinishDate)}`
                  : review.placement.forecastStatus.replace(/_/g, " ")}
              </div>
            </div>

            {/* Social Verdict */}
            <div className="py-3.5 grid grid-cols-1 md:grid-cols-12 gap-2 items-baseline">
              <div className="md:col-span-4 flex items-center gap-2">
                <Link
                  href="/social"
                  className="font-display text-[22px] text-on-surface hover:underline"
                >
                  Social Life
                </Link>
                <span className="px-2 py-0.5 rounded bg-surface-container text-[11px] font-medium text-on-surface capitalize">
                  {verdictBadge(review.social.verdict)}
                </span>
              </div>
              <div className="md:col-span-5 text-[13px] text-on-surface tabular-nums">
                {review.social.openPromisesCount} open promise
                {review.social.openPromisesCount === 1 ? "" : "s"} ·{" "}
                {review.social.confirmedPlansCount} confirmed plan
                {review.social.confirmedPlansCount === 1 ? "" : "s"}
              </div>
              <div className="md:col-span-3 md:text-right text-[12px] text-on-surface-variant">
                {review.social.waitingForReplyCount} waiting for reply
              </div>
            </div>
          </div>

          {/* Weekly Slack, Drift & Next Decision */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-[13px] tabular-nums">
            <div className="rounded border border-outline-variant bg-surface-container/30 p-3">
              <div className="text-[11px] text-on-surface-variant">
                Usable slack
              </div>
              <div className="font-medium text-on-surface mt-0.5">
                {review.overall?.usableSlackDays ?? 0} buffer day
                {(review.overall?.usableSlackDays ?? 0) === 1 ? "" : "s"}
              </div>
            </div>
            <div className="rounded border border-outline-variant bg-surface-container/30 p-3">
              <div className="text-[11px] text-on-surface-variant">
                Open overdue / Late vs postponed
              </div>
              <div className="font-medium text-on-surface mt-0.5">
                {review.overall?.stillOpenOverdue?.length ?? 0} overdue ·{" "}
                {review.overall?.completedLate?.length ?? 0} late ·{" "}
                {review.overall?.deliberatelyPostponedCount ?? 0} postponed
              </div>
            </div>
            <div className="md:col-span-2 rounded border border-primary/50 bg-surface-container/50 p-3">
              <div className="text-[11px] text-on-surface-variant">
                Most important weekly decision
              </div>
              <div className="font-medium text-on-surface mt-0.5">
                {review.overall?.nextDecision ?? "No urgent schedule decision."}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* ASK HAGEN INPUT */}
      <section
        aria-labelledby="ask-hagen-heading"
        className="flex flex-col gap-4"
      >
        <div>
          <h2
            id="ask-hagen-heading"
            className="font-display text-[26px] text-on-surface"
          >
            Ask Hagen about your schedule
          </h2>
          <p className="text-[13px] text-on-surface-variant">
            Ask in plain text (for example: &ldquo;Can I keep Friday free?&rdquo;)
            to preview schedule options without changing approved dates.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            aria-label="Ask Hagen"
            value={promptText}
            placeholder="Can I keep Friday free?"
            onChange={(e) => {
              clientRequestIdRef.current = crypto.randomUUID();
              setPromptText(e.target.value);
            }}
            className="flex-1 rounded border border-outline-variant bg-surface px-3.5 py-2.5 text-[14px] text-on-surface"
          />
          <button
            type="submit"
            disabled={submitting || !promptText.trim()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-primary text-on-primary text-[13px] font-medium disabled:opacity-60"
          >
            <Send className="size-4" aria-hidden="true" />
            <span>
              {submitting
                ? "Submitting..."
                : validated?.needsClarification
                  ? "Reply to Hagen"
                  : "Ask Hagen"}
            </span>
          </button>
          {(run || activeRunId) && (
            <button
              type="button"
              onClick={handleNewTopic}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded border border-outline-variant bg-surface text-[13px] text-on-surface-variant hover:text-on-surface"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>New topic</span>
            </button>
          )}
        </form>

        {submitError && (
          <div
            role="alert"
            className="rounded border border-outline-variant bg-surface-container p-3 text-[13px] text-on-surface"
          >
            {submitError}
          </div>
        )}

        {/* Active / Recovered Run Status */}
        {run && (
          <div className="rounded border border-outline-variant bg-surface-container/30 p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[13px]">
                {!TERMINAL_STATUSES.has(run.status) &&
                  run.status !== "paused_credential" && (
                    <Loader2
                      className="size-4 animate-spin text-primary"
                      aria-hidden="true"
                    />
                  )}
                <span className="font-medium text-on-surface">
                  &ldquo;{run.originalRequest}&rdquo;
                </span>
                <span className="px-2 py-0.5 rounded bg-surface-container text-[11px] font-medium text-on-surface">
                  {run.status.replace(/_/g, " ")}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {run.status === "paused_credential" && (
                  <button
                    type="button"
                    onClick={() => void handleResumeRun()}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-primary text-on-primary text-[12px] font-medium"
                  >
                    <Play className="size-3.5" aria-hidden="true" />
                    <span>Resume run</span>
                  </button>
                )}
                {!TERMINAL_STATUSES.has(run.status) && (
                  <button
                    type="button"
                    onClick={() => void handleCancelRun()}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-outline-variant bg-surface text-[12px] text-on-surface-variant hover:text-on-surface"
                  >
                    <XCircle className="size-3.5" aria-hidden="true" />
                    <span>Cancel run</span>
                  </button>
                )}
              </div>
            </div>

            {run.status === "retry_wait" && (
              <p className="text-[12px] text-on-surface-variant tabular-nums">
                Waiting for transient retry (attempt {run.attemptCount})
                {run.nextRetryAt
                  ? ` · Next attempt at ${new Date(run.nextRetryAt).toLocaleTimeString()}`
                  : ""}
              </p>
            )}

            {run.status === "paused_credential" && (
              <p className="text-[13px] text-on-surface">
                Paused on Gemini configuration. Fix credentials and click Resume run.
              </p>
            )}

            {run.status === "failed" && (
              <p className="text-[13px] text-on-surface">
                Unable to complete request ({run.errorCategory ?? "error"}).
              </p>
            )}

            {/* Plain-text model / deterministic narrative */}
            {validated?.summary && (
              <div className="rounded border border-outline-variant/70 bg-surface p-3.5 flex flex-col gap-1.5 text-[13px]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-on-surface-variant">
                    {run.model && run.model !== "deterministic-policy"
                      ? run.model
                      : "Hagen"}
                  </span>
                  {validated.dateRange && (
                    <span className="text-[11px] text-on-surface-variant tabular-nums">
                      {validated.dateRange.from} to {validated.dateRange.to}
                    </span>
                  )}
                </div>
                <p className="text-on-surface">{validated.summary}</p>
                {validated.recommendation && (
                  <p className="text-on-surface-variant">
                    {validated.recommendation}
                  </p>
                )}
                {validated.singleOptionReason && (
                  <p className="text-[12px] text-on-surface-variant">
                    {validated.singleOptionReason}
                  </p>
                )}
                {validated.undoAction && (
                  <div className="pt-1 flex items-center gap-2">
                    {validated.undoAction.undone ? (
                      <span className="text-[12px] font-medium text-on-surface-variant">
                        Completion undone.
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={undoing}
                        onClick={() => void handleUndoCompletion()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-outline-variant bg-surface-container/50 text-[12px] font-medium text-on-surface hover:bg-surface-container disabled:opacity-60"
                      >
                        <RotateCcw className="size-3.5" aria-hidden="true" />
                        <span>{undoing ? "Undoing..." : "Undo completion"}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {validated?.alreadyFree && (
              <div className="rounded border border-outline-variant bg-surface p-3.5 text-[13px] text-on-surface">
                <strong>Already free:</strong> No schedule change or proposal
                is needed.
              </div>
            )}

            {validated?.missingPlan && (
              <div className="rounded border border-outline-variant bg-surface p-3.5 text-[13px] text-on-surface">
                <strong>No plan yet:</strong> I don&apos;t have a plan for that
                date yet.
              </div>
            )}

            {validated?.needsClarification && validated.clarificationQuestion && (
              <div className="rounded border border-primary bg-surface p-3.5 text-[13px] text-on-surface">
                <strong>Clarification needed:</strong>{" "}
                {validated.clarificationQuestion}
              </div>
            )}

            {validated?.readOnlySimulation &&
              validated.simulatedOptions &&
              validated.simulatedOptions.length > 0 && (
                <div className="rounded border border-outline-variant bg-surface p-3.5 flex flex-col gap-2 text-[13px]">
                  <span className="text-[11px] font-medium text-on-surface-variant">
                    Read-only impact forecast (no calendar changes applied)
                  </span>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {validated.simulatedOptions.map((opt) => (
                      <div
                        key={opt.optionId}
                        className="rounded border border-outline-variant/70 p-2.5 flex flex-col gap-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-on-surface">
                            {opt.label}
                          </span>
                          <span className="text-[11px] text-on-surface-variant tabular-nums">
                            {opt.remainingBufferDays}d slack left
                          </span>
                        </div>
                        <p className="text-[12px] text-on-surface-variant">
                          {opt.explanation ??
                            `${opt.bufferDaysConsumed} buffer day(s) used; ${opt.movedMilestones.length} milestone(s) moved.`}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {validated?.selectedOptionPreview && (
              <div className="rounded border border-primary bg-surface p-3.5 flex flex-col gap-2.5 text-[13px]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium text-on-surface">
                    Ready to apply: {validated.selectedOptionPreview.label}
                  </span>
                  {validated.selectedOptionPreview.recalculated && (
                    <span className="text-[11px] px-2 py-0.5 rounded bg-surface-container text-on-surface-variant">
                      Recalculated against latest plan
                    </span>
                  )}
                </div>
                {validated.selectedOptionPreview.movedMilestones.length > 0 && (
                  <ul className="text-[12px] text-on-surface-variant flex flex-col gap-1 tabular-nums">
                    {validated.selectedOptionPreview.movedMilestones.map((m) => (
                      <li key={m.code}>
                        {m.code}: {m.fromDue} → {m.toDue}
                      </li>
                    ))}
                  </ul>
                )}
                {selectionNotice ? (
                  <p className="text-[12px] font-medium text-on-surface">
                    {selectionNotice}
                  </p>
                ) : (
                  <div>
                    <button
                      type="button"
                      disabled={approvingSelection}
                      onClick={() => void handleApproveSelectedPreview()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-primary text-on-primary text-[12px] font-medium disabled:opacity-60"
                    >
                      <span>
                        {approvingSelection
                          ? "Applying..."
                          : "Approve selected option"}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* PLAN REVIEW OPTIONS */}
        {proposal && (
          <HagenPlanReview
            proposal={proposal}
            onApproved={async () => {
              await loadWeeklyReview({ silent: true, privacyFlag: privacy });
              if (activeRunId) await fetchRunById(activeRunId);
            }}
            onRequestFreshPreview={() => {
              if (run?.originalRequest) {
                clientRequestIdRef.current = crypto.randomUUID();
                void submitRunRequest(run.originalRequest);
              }
            }}
            onUnauthorized={markExpired}
          />
        )}
      </section>
    </AppShell>
  );
}
