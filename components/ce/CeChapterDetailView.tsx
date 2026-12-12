"use client";

import { ArrowLeft, CheckCircle2, Edit3, PlusCircle, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { CeLogProgressPanel } from "@/components/ce/CeLogProgressPanel";
import { CeRevisionActions } from "@/components/ce/CeRevisionActions";
import { CeSubnav } from "@/components/ce/CeSubnav";
import { AppShell } from "@/components/shell/AppShell";
import {
  ApiError,
  completeCeChapterFirstPass,
  getCalendar,
  getCeChapterDetail,
  getPlanCompare,
  getWeeklyReview,
  type CeChapterDetail,
  type CeSession,
  type CeSessionMutationResponse,
  type PlanCompareResponse,
} from "@/lib/api";
import {
  addDaysIso,
  formatConfidence,
  formatIsoDate,
  getTodayKolkataIso,
} from "@/lib/format";
import { useFocusRevalidation } from "@/lib/useFocusRevalidation";

interface CeChapterDetailViewProps {
  chapterId: string;
}

export function CeChapterDetailView({ chapterId }: CeChapterDetailViewProps) {
  const { signOut, markExpired } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [chapter, setChapter] = useState<CeChapterDetail | null>(null);
  const [compare, setCompare] = useState<PlanCompareResponse | null>(null);
  const [calendarDatesByMilestone, setCalendarDatesByMilestone] = useState<
    Record<string, string>
  >({});
  const [asOfDate, setAsOfDate] = useState(() => getTodayKolkataIso());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sectionError, setSectionError] = useState<string | null>(null);

  const [panelOpen, setPanelOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<CeSession | null>(null);
  const [consequences, setConsequences] = useState<string[]>([]);
  const logTriggerRef = useRef<HTMLButtonElement>(null);

  const [completeDate, setCompleteDate] = useState(() => getTodayKolkataIso());
  const [intervalDays, setIntervalDays] = useState("3");
  const [completing, setCompleting] = useState(false);
  const [completeFeedback, setCompleteFeedback] = useState<string | null>(null);

  const loadDetail = useCallback(
    async (silent = false) => {
      if (!silent) {
        setLoading(true);
        setError(null);
      }
      try {
        const [detail, wrSettled, cmpSettled] = await Promise.all([
          getCeChapterDetail(chapterId),
          getWeeklyReview(false).then(
            (v) => ({ ok: true as const, value: v }),
            () => ({ ok: false as const }),
          ),
          getPlanCompare().then(
            (v) => ({ ok: true as const, value: v }),
            () => ({ ok: false as const }),
          ),
        ]);
        const today =
          wrSettled.ok && wrSettled.value?.asOfDate
            ? wrSettled.value.asOfDate
            : getTodayKolkataIso();
        setAsOfDate(today);
        setChapter(detail);
        setCompare(cmpSettled.ok ? cmpSettled.value : null);

        const calSettled = await getCalendar(today, addDaysIso(today, 35), {
          workspace: "ce",
        }).then(
          (v) => ({ ok: true as const, value: v }),
          () => ({ ok: false as const }),
        );
        const map: Record<string, string> = {};
        if (calSettled.ok) {
          for (const day of calSettled.value.days) {
            for (const item of day.items) {
              if (!map[item.milestoneId]) {
                map[item.milestoneId] = day.date;
              }
            }
          }
        }
        setCalendarDatesByMilestone(map);
        const errs: string[] = [];
        if (!cmpSettled.ok) errs.push("Couldn't load deadline comparison.");
        if (!calSettled.ok) errs.push("Couldn't load CE calendar dates.");
        setSectionError(errs.length > 0 ? errs.join(" ") : null);
        setError(null);
      } catch (err) {
        if (err instanceof ApiError && err.code === "unauthorized") {
          markExpired();
          return;
        }
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load CE chapter details.",
        );
      } finally {
        setLoading(false);
      }
    },
    [chapterId, markExpired],
  );

  useEffect(() => {
    const id = setTimeout(() => {
      void loadDetail(false);
    }, 0);
    return () => clearTimeout(id);
  }, [loadDetail]);

  useFocusRevalidation(() => {
    void loadDetail(true);
  }, true);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
    }
  }

  function openNewLog() {
    setEditingSession(null);
    setPanelOpen(true);
  }

  function openEditSession(session: CeSession) {
    setEditingSession(session);
    setPanelOpen(true);
  }

  async function handleSaved(res: CeSessionMutationResponse) {
    if (res.consequences && res.consequences.length > 0) {
      setConsequences(res.consequences);
    } else {
      setConsequences([]);
    }
    setCompleteFeedback(null);
    await loadDetail(true);
  }

  async function handleConfirmFirstPass() {
    if (!chapter) return;
    setCompleting(true);
    setCompleteFeedback(null);
    try {
      const res = await completeCeChapterFirstPass(chapter.id, {
        actualDate: completeDate,
        intervalDays: Number(intervalDays) || 3,
      });
      setCompleteFeedback(
        `First pass confirmed. Revision #${res.revision.revisionNumber} is pending review for ${formatIsoDate(res.revision.suggestedDate)}.`,
      );
      await loadDetail(true);
    } catch (err) {
      if (err instanceof ApiError && err.code === "unauthorized") {
        markExpired();
        return;
      }
      setCompleteFeedback(
        err instanceof Error
          ? err.message
          : "Cannot complete first pass until all assignments are finished.",
      );
    } finally {
      setCompleting(false);
    }
  }

  const compareMilestone =
    chapter?.milestoneId && compare?.milestones
      ? compare.milestones.find((m) => m.milestoneId === chapter.milestoneId)
      : undefined;

  return (
    <AppShell
      dateLabel={formatIsoDate(asOfDate)}
      onSignOut={handleSignOut}
      signingOut={signingOut}
    >
      <CeSubnav />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/ce"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-on-surface-variant hover:text-on-surface"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Back to CE Overview</span>
        </Link>
        <button
          type="button"
          onClick={() => void loadDetail(false)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-outline-variant text-[12px] font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container/60"
        >
          <RefreshCw className="size-3.5" aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      {loading ? (
        <p className="py-6 text-[14px] text-on-surface-variant">
          Loading chapter detail...
        </p>
      ) : error ? (
        <div className="rounded border border-outline-variant bg-surface-container p-5 flex items-center justify-between gap-4">
          <p className="text-[14px] text-on-surface">{error}</p>
          <button
            type="button"
            onClick={() => void loadDetail(false)}
            className="px-3 py-1.5 rounded border border-outline-variant bg-surface text-[13px] font-medium text-on-surface"
          >
            Retry
          </button>
        </div>
      ) : chapter ? (
        <>
          {sectionError && (
            <div
              role="alert"
              className="rounded border border-outline-variant bg-surface-container p-3.5 flex items-center justify-between gap-3 text-[13px]"
            >
              <span>{sectionError}</span>
              <button
                type="button"
                onClick={() => void loadDetail(false)}
                className="px-3 py-1 rounded border border-outline-variant bg-surface text-[12px] font-medium"
              >
                Retry
              </button>
            </div>
          )}
          {/* Chapter Hero */}
          <section className="flex flex-col gap-4 pb-6 border-b border-outline-variant">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
              <div className="flex flex-col gap-1.5">
                <p className="text-[13px] font-medium text-on-surface-variant">
                  {chapter.code} · {chapter.subject} · Pass {chapter.currentPass}
                </p>
                <h1 className="font-display text-[36px] leading-[1.08] lg:text-[46px] text-on-surface">
                  {chapter.title}
                </h1>
                <p className="text-[14px] text-on-surface-variant max-w-2xl">
                  {chapter.syllabusScope}
                </p>
                <p className="text-[12px] text-on-surface-variant">
                  Source: {chapter.sourceReference}
                  {!chapter.isVerifiedCurriculum
                    ? " (unverified fixture curriculum)"
                    : ""}
                </p>
              </div>

              <button
                ref={logTriggerRef}
                type="button"
                onClick={openNewLog}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded bg-primary text-on-primary text-[13px] font-medium shrink-0 self-start"
              >
                <PlusCircle className="size-4" aria-hidden="true" />
                <span>Log progress</span>
              </button>
            </div>

            {/* Deadlines & Confidence */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-outline-variant/60 text-[13px] tabular-nums">
              <div>
                <div className="text-[11px] text-on-surface-variant">
                  Approved deadline
                </div>
                <div className="font-medium text-on-surface mt-0.5">
                  {formatIsoDate(chapter.approvedDeadline)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-on-surface-variant">
                  Original agreed deadline
                </div>
                <div className="font-medium text-on-surface mt-0.5">
                  {formatIsoDate(
                    compareMilestone?.agreedDeadline ?? chapter.approvedDeadline,
                  )}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-on-surface-variant">
                  First-pass completion
                </div>
                <div className="font-medium text-on-surface mt-0.5">
                  {chapter.firstPassCompletedOn
                    ? `${formatIsoDate(chapter.firstPassCompletedOn)}${
                        compareMilestone?.completedLate
                          ? ` (${compareMilestone.daysLate}d late)`
                          : ""
                      }`
                    : "In progress"}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-on-surface-variant">
                  My confidence (self-rating)
                </div>
                <div className="font-medium text-on-surface mt-0.5">
                  {chapter.manualConfidence != null
                    ? `My confidence · ${chapter.manualConfidence}/5`
                    : "Unrated"}
                </div>
              </div>
            </div>
          </section>

          {consequences.length > 0 && (
            <div
              role="status"
              className="rounded border border-outline-variant bg-surface-container p-4 text-[13px] text-on-surface"
            >
              <strong>Schedule notice:</strong> {consequences.join(" ")}
            </div>
          )}

          {/* Assignments */}
          <section
            id="assignments"
            aria-labelledby="assignments-heading"
            className="flex flex-col gap-3 pb-6 border-b border-outline-variant"
          >
            <h2
              id="assignments-heading"
              className="font-display text-[24px] leading-[1.15] text-on-surface"
            >
              Chapter resources
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {chapter.assignments.map((a) => {
                const isWholeSet = a.targetCount <= 1;
                const pct =
                  a.targetCount > 0
                    ? Math.min(100, Math.round((a.completedCount / a.targetCount) * 100))
                    : 0;
                const radius = 18;
                const circumference = 2 * Math.PI * radius;
                const dashOffset = circumference - (pct / 100) * circumference;

                return (
                  <div
                    key={a.id}
                    className="rounded-xl border border-outline-variant bg-surface-container/30 p-4 flex flex-col gap-3 tabular-nums"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <span className="text-[15px] font-medium text-on-surface">
                          {a.resourceName}
                        </span>
                        <span className="text-[12px] text-on-surface-variant">
                          {isWholeSet
                            ? a.completedCount > 0
                              ? "Completed"
                              : "Not started"
                            : `${a.completedCount}/${a.targetCount} completed`}
                        </span>
                      </div>

                      {/* Circular Progress Ring */}
                      <div
                        className="relative size-12 shrink-0 flex items-center justify-center"
                        role="progressbar"
                        aria-label={`${a.resourceName} progress`}
                        aria-valuenow={a.completedCount}
                        aria-valuemin={0}
                        aria-valuemax={Math.max(1, a.targetCount)}
                      >
                        <svg
                          className="size-12 -rotate-90"
                          viewBox="0 0 44 44"
                          aria-hidden="true"
                        >
                          <circle
                            cx="22"
                            cy="22"
                            r={radius}
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="4"
                            className="text-surface-container"
                          />
                          <circle
                            cx="22"
                            cy="22"
                            r={radius}
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="4"
                            strokeLinecap="round"
                            strokeDasharray={circumference}
                            strokeDashoffset={dashOffset}
                            className="text-primary transition-[stroke-dashoffset] duration-300"
                          />
                        </svg>
                        <span className="absolute text-[10px] font-medium text-on-surface">
                          {pct}%
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-on-surface-variant">
                      <span>
                        {a.bookmark
                          ? `Bookmark: ${a.bookmark}`
                          : "No bookmark saved"}
                        {!isWholeSet && a.nextSequentialItem
                          ? ` · Next ${a.nextSequentialItem}`
                          : ""}
                      </span>
                    </div>
                    {a.itemRange && (
                      <p className="text-[12px] text-on-surface-variant">
                        {a.itemRange}
                      </p>
                    )}
                    {a.flaggedItems.length > 0 && (
                      <div className="text-[12px] text-on-surface-variant">
                        Retry flags: {a.flaggedItems.join(", ")}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* First-Pass Completion Action */}
            {!chapter.firstPassCompletedOn && (
              <div className="rounded border border-outline-variant bg-surface-container/40 p-4 flex flex-col gap-3 mt-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-[14px] font-medium text-on-surface">
                      First-Pass Completion
                    </div>
                    <p className="text-[12px] text-on-surface-variant">
                      Confirm once all chapter assignments reach their targets to
                      schedule a revision proposal.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="date"
                      aria-label="Completion date"
                      value={completeDate}
                      onChange={(e) => setCompleteDate(e.target.value)}
                      className="rounded border border-outline-variant bg-surface px-2.5 py-1.5 text-[12px] text-on-surface"
                    />
                    <input
                      type="number"
                      min={1}
                      max={90}
                      aria-label="Revision interval days"
                      value={intervalDays}
                      onChange={(e) => setIntervalDays(e.target.value)}
                      className="w-16 rounded border border-outline-variant bg-surface px-2.5 py-1.5 text-[12px] text-on-surface tabular-nums"
                    />
                    <button
                      type="button"
                      disabled={completing}
                      onClick={() => void handleConfirmFirstPass()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-primary text-on-primary text-[12px] font-medium disabled:opacity-60"
                    >
                      <CheckCircle2 className="size-3.5" aria-hidden="true" />
                      <span>
                        {completing
                          ? "Confirming..."
                          : "Confirm first-pass complete"}
                      </span>
                    </button>
                  </div>
                </div>

                {completeFeedback && (
                  <p
                    role="status"
                    className="text-[13px] text-on-surface bg-surface rounded border border-outline-variant p-3"
                  >
                    {completeFeedback}
                  </p>
                )}
              </div>
            )}
          </section>

          {/* Revision History & Approval */}
          <section
            aria-labelledby="revisions-heading"
            className="flex flex-col gap-3 pb-6 border-b border-outline-variant"
          >
            <h2
              id="revisions-heading"
              className="font-display text-[24px] leading-[1.15] text-on-surface"
            >
              Revisions
            </h2>
            <CeRevisionActions
              revisions={chapter.revisions}
              defaultDate={asOfDate}
              calendarDatesByMilestone={calendarDatesByMilestone}
              onUpdated={() => loadDetail(true)}
              onUnauthorized={markExpired}
            />
          </section>

          {/* Session History & Correction */}
          <section
            aria-labelledby="sessions-heading"
            className="flex flex-col gap-3"
          >
            <h2
              id="sessions-heading"
              className="font-display text-[24px] leading-[1.15] text-on-surface"
            >
              Study Sessions
            </h2>
            {chapter.sessions.length === 0 ? (
              <p className="text-[13px] text-on-surface-variant">
                No study sessions logged yet for this chapter.
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {chapter.sessions.map((s) => (
                  <div
                    key={s.id}
                    className="rounded border border-outline-variant bg-surface-container/30 p-4 flex flex-col gap-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[13px] font-medium text-on-surface tabular-nums">
                        {formatIsoDate(s.actualDate)}
                        {s.manualConfidence != null
                          ? ` · ${formatConfidence(s.manualConfidence)}`
                          : ""}
                      </span>
                      <button
                        type="button"
                        onClick={() => openEditSession(s)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-outline-variant bg-surface text-[12px] font-medium text-on-surface hover:bg-surface-container"
                      >
                        <Edit3 className="size-3" aria-hidden="true" />
                        <span>Edit session</span>
                      </button>
                    </div>
                    {s.note && (
                      <p className="text-[13px] text-on-surface-variant">
                        {s.note}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-3 text-[12px] text-on-surface-variant tabular-nums">
                      {s.items.map((item) => {
                        const assign = chapter.assignments.find(
                          (a) => a.id === item.assignmentId,
                        );
                        return (
                          <span key={item.id}>
                            {assign?.resourceName ?? "Assignment"}:{" "}
                            {item.inputMode === "delta"
                              ? `+${item.quantityDelta}`
                              : `total ${item.quantityDelta}`}
                            {item.bookmark ? ` (${item.bookmark})` : ""}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <CeLogProgressPanel
            open={panelOpen}
            chapterId={chapter.id}
            chapterTitle={chapter.title}
            assignments={chapter.assignments}
            defaultDate={asOfDate}
            defaultConfidence={chapter.manualConfidence}
            editingSession={editingSession}
            onClose={() => setPanelOpen(false)}
            onSaved={handleSaved}
            onUnauthorized={markExpired}
            restoreFocusTo={logTriggerRef}
          />
        </>
      ) : null}
    </AppShell>
  );
}
