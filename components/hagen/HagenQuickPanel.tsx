"use client";

import {
  Loader2,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { HagenPlanReview } from "@/components/hagen/HagenPlanReview";
import {
  ApiError,
  cancelHagenRun,
  createHagenRun,
  getHagenRun,
  resumeHagenRun,
  undoHagenRun,
  type HagenRunStatusResponse,
} from "@/lib/api";

const STORAGE_RUN_KEY = "dockstation.activeHagenRunId";
const TERMINAL_STATUSES = new Set(["completed", "cancelled", "failed"]);

const QUICK_PROMPTS = [
  "How am I doing this week?",
  "Can I keep Friday free?",
  "Am I on track for SSC JE?",
];

export function HagenQuickPanel({
  onMutationComplete,
  onUnauthorized,
}: {
  onMutationComplete?: () => void;
  onUnauthorized?: () => void;
}) {
  const [promptText, setPromptText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [undoing, setUndoing] = useState(false);
  const [activeRunId, setActiveRunId] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      return window.localStorage.getItem(STORAGE_RUN_KEY);
    }
    return null;
  });
  const [runState, setRunState] = useState<HagenRunStatusResponse | null>(null);
  const clientRequestIdRef = useRef<string>(crypto.randomUUID());

  const pollRun = useCallback(
    async (runId: string) => {
      try {
        const res = await getHagenRun(runId);
        setRunState(res);
        if (
          res.run.status === "completed" &&
          (res.run.validatedOutput?.summary ||
            res.run.validatedOutput?.undoAction)
        ) {
          onMutationComplete?.();
        }
      } catch (err) {
        if (err instanceof ApiError && err.code === "unauthorized") {
          onUnauthorized?.();
          return;
        }
        if (err instanceof ApiError && err.status === 404) {
          if (typeof window !== "undefined") {
            window.localStorage.removeItem(STORAGE_RUN_KEY);
          }
          setActiveRunId(null);
          setRunState(null);
        }
      }
    },
    [onMutationComplete, onUnauthorized],
  );

  useEffect(() => {
    if (!activeRunId) return;
    const id = setTimeout(() => {
      void pollRun(activeRunId);
    }, 0);
    return () => clearTimeout(id);
  }, [activeRunId, pollRun]);

  useEffect(() => {
    if (!activeRunId || !runState) return;
    if (TERMINAL_STATUSES.has(runState.run.status)) return;
    const id = setInterval(() => {
      void pollRun(activeRunId);
    }, 2000);
    return () => clearInterval(id);
  }, [activeRunId, runState, pollRun]);

  async function submitPrompt(text: string) {
    const trimmed = text.trim();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const parentRunId = runState?.run.id ?? activeRunId ?? undefined;
      const res = await createHagenRun({
        originalRequest: trimmed,
        clientRequestId: clientRequestIdRef.current,
        parentRunId,
      });
      clientRequestIdRef.current = crypto.randomUUID();
      setPromptText("");
      setActiveRunId(res.run.id);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(STORAGE_RUN_KEY, res.run.id);
      }
      setRunState({
        run: res.run,
        proposals: [],
      });
      if (!TERMINAL_STATUSES.has(res.run.status)) {
        void pollRun(res.run.id);
      } else {
        void pollRun(res.run.id);
      }
    } catch (err) {
      if (err instanceof ApiError && err.code === "unauthorized") {
        onUnauthorized?.();
        return;
      }
      setSubmitError(
        err instanceof Error ? err.message : "Failed to reach Hagen.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void submitPrompt(promptText);
  }

  function handleResetThread() {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(STORAGE_RUN_KEY);
    }
    setActiveRunId(null);
    setRunState(null);
    setSubmitError(null);
  }

  async function handleUndo() {
    if (!runState || undoing) return;
    setUndoing(true);
    try {
      await undoHagenRun(runState.run.id);
      await pollRun(runState.run.id);
      onMutationComplete?.();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Could not undo action.",
      );
    } finally {
      setUndoing(false);
    }
  }

  async function handleCancel() {
    if (!activeRunId) return;
    const res = await cancelHagenRun(activeRunId);
    setRunState(res);
  }

  async function handleResume() {
    if (!activeRunId) return;
    const res = await resumeHagenRun(activeRunId);
    setRunState(res);
  }

  const run = runState?.run ?? null;
  const output = run?.validatedOutput ?? null;
  const proposal = runState?.proposals?.[0] ?? null;
  const isWaiting = run != null && !TERMINAL_STATUSES.has(run.status);

  return (
    <section
      aria-labelledby="home-hagen-heading"
      className="rounded-md border border-outline-variant bg-surface-container/45 p-5 flex flex-col gap-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-primary" aria-hidden="true" />
          <h2
            id="home-hagen-heading"
            className="font-display text-[24px] leading-[1.15] text-on-surface"
          >
            Ask Hagen
          </h2>
        </div>
        <div className="flex items-center gap-3">
          {run && (
            <button
              type="button"
              onClick={handleResetThread}
              className="inline-flex items-center gap-1 text-[12px] text-on-surface-variant hover:text-on-surface"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>New topic</span>
            </button>
          )}
          <Link
            href="/hagen"
            className="text-[12px] font-medium text-primary hover:underline underline-offset-4"
          >
            Full briefing →
          </Link>
        </div>
      </div>

      <p className="text-[13px] text-on-surface-variant">
        Ask about your week, simulate freeing a day, log a chapter, or edit
        lecture &amp; problem counts (for example:{" "}
        <span className="italic">
          &ldquo;For Engineering Mechanics Part 1, set 38 lectures and 40
          problems&rdquo;
        </span>
        ).
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={promptText}
          onChange={(e) => setPromptText(e.target.value)}
          placeholder="Ask Hagen or tell him what to update…"
          aria-label="Ask Hagen"
          className="flex-1 min-w-0 rounded border border-outline-variant bg-surface px-3.5 py-2.5 text-[14px] text-on-surface placeholder:text-on-surface-variant/70 focus:outline-none focus:border-primary"
        />
        <button
          type="submit"
          disabled={submitting || !promptText.trim()}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded bg-primary text-on-primary text-[13px] font-medium hover:opacity-95 disabled:opacity-50 shrink-0"
        >
          {submitting ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="size-4" aria-hidden="true" />
          )}
          <span>{run ? "Reply" : "Ask Hagen"}</span>
        </button>
      </form>

      {!run && (
        <div className="flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => void submitPrompt(q)}
              className="px-2.5 py-1 rounded border border-outline-variant bg-surface text-[12px] text-on-surface-variant hover:text-on-surface hover:border-primary/60 transition-colors"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {submitError && (
        <div className="rounded border border-outline-variant bg-surface p-3 text-[13px] text-on-surface">
          {submitError}
        </div>
      )}

      {run && (
        <div className="rounded border border-outline-variant bg-surface p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
            <span className="font-medium text-on-surface truncate">
              &ldquo;{run.originalRequest}&rdquo;
            </span>
            <span className="px-2 py-0.5 rounded bg-surface-container text-on-surface-variant capitalize">
              {run.status.replace(/_/g, " ")}
            </span>
          </div>

          {isWaiting && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-on-surface-variant">
              <span className="inline-flex items-center gap-1.5">
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                {run.status === "retry_wait"
                  ? `Waiting for retry (attempt ${run.attemptCount})`
                  : "Thinking…"}
              </span>
              <div className="flex items-center gap-2">
                {run.status === "retry_wait" && (
                  <button
                    type="button"
                    onClick={() => void handleResume()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-outline-variant text-on-surface hover:bg-surface-container"
                  >
                    <Play className="size-3" aria-hidden="true" />
                    Retry now
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleCancel()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-outline-variant text-on-surface-variant hover:text-on-surface"
                >
                  <XCircle className="size-3" aria-hidden="true" />
                  Cancel
                </button>
              </div>
            </div>
          )}

          {run.status === "failed" && (
            <p className="text-[13px] text-on-surface">
              {run.sanitizedError ?? "Hagen could not complete this request."}
            </p>
          )}

          {output?.needsClarification && output.clarificationQuestion && (
            <p className="text-[14px] text-on-surface">
              {output.clarificationQuestion}
            </p>
          )}

          {!output?.needsClarification && output?.summary && (
            <div className="flex flex-col gap-2">
              <p className="text-[14px] leading-[21px] text-on-surface whitespace-pre-line">
                {output.summary}
              </p>
              {output.recommendation && (
                <p className="text-[12px] text-on-surface-variant">
                  Next: {output.recommendation}
                </p>
              )}
              {output.undoAction && !output.undoAction.undone && (
                <div>
                  <button
                    type="button"
                    onClick={() => void handleUndo()}
                    disabled={undoing}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-outline-variant text-[12px] font-medium text-on-surface hover:bg-surface-container"
                  >
                    {undoing ? "Undoing…" : "Undo"}
                  </button>
                </div>
              )}
            </div>
          )}

          {proposal && (
            <HagenPlanReview
              proposal={proposal}
              onApproved={async () => {
                await pollRun(run.id);
                onMutationComplete?.();
              }}
              onRequestFreshPreview={() => {
                if (run.originalRequest) {
                  clientRequestIdRef.current = crypto.randomUUID();
                  void submitPrompt(run.originalRequest);
                }
              }}
              onUnauthorized={() => onUnauthorized?.()}
            />
          )}
        </div>
      )}
    </section>
  );
}
