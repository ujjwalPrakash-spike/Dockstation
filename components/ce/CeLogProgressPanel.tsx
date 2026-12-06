"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ApiError,
  correctCeSession,
  logCeSession,
  type CeAssignment,
  type CeSession,
  type CeSessionMutationResponse,
} from "@/lib/api";
import { MOTION_TRANSITIONS } from "@/lib/motion";

interface AssignmentDraft {
  assignmentId: string;
  inputMode: "delta" | "cumulative";
  value: string;
  bookmark: string;
  flaggedText: string;
}

interface CeLogProgressPanelProps {
  open: boolean;
  chapterId: string;
  chapterTitle: string;
  assignments: CeAssignment[];
  defaultDate: string;
  defaultConfidence: number | null;
  editingSession: CeSession | null;
  onClose: () => void;
  onSaved: (res: CeSessionMutationResponse) => void;
  onUnauthorized: () => void;
  restoreFocusTo: React.RefObject<HTMLButtonElement | null>;
}

function buildInitialDrafts(
  assignments: CeAssignment[],
  editingSession: CeSession | null,
): AssignmentDraft[] {
  return assignments.map((a) => {
    const existing = editingSession?.items.find((i) => i.assignmentId === a.id);
    if (existing) {
      return {
        assignmentId: a.id,
        inputMode: existing.inputMode,
        value: String(existing.quantityDelta),
        bookmark: existing.bookmark ?? a.bookmark ?? "",
        flaggedText: (existing.flaggedItems ?? a.flaggedItems ?? []).join(", "),
      };
    }
    return {
      assignmentId: a.id,
      inputMode: "delta",
      value: "0",
      bookmark: a.bookmark ?? "",
      flaggedText: (a.flaggedItems ?? []).join(", "),
    };
  });
}

export function CeLogProgressPanel(props: CeLogProgressPanelProps) {
  const { open, editingSession, onClose, restoreFocusTo } = props;

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
        restoreFocusTo.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose, restoreFocusTo]);

  return (
    <AnimatePresence>
      {open && (
        <CeLogProgressForm
          key={editingSession?.id ?? "new"}
          {...props}
        />
      )}
    </AnimatePresence>
  );
}

function CeLogProgressForm({
  chapterId,
  chapterTitle,
  assignments,
  defaultDate,
  defaultConfidence,
  editingSession,
  onClose,
  onSaved,
  onUnauthorized,
  restoreFocusTo,
}: CeLogProgressPanelProps) {
  const [actualDate, setActualDate] = useState(
    editingSession?.actualDate ?? defaultDate,
  );
  const [confidence, setConfidence] = useState<string>(
    editingSession?.manualConfidence != null
      ? String(editingSession.manualConfidence)
      : defaultConfidence != null
        ? String(defaultConfidence)
        : "",
  );
  const [note, setNote] = useState(editingSession?.note ?? "");
  const [drafts, setDrafts] = useState<AssignmentDraft[]>(() =>
    buildInitialDrafts(assignments, editingSession),
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const clientRequestIdRef = useRef<string>(crypto.randomUUID());
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeBtnRef.current?.focus();
  }, []);

  function updateDraft(
    assignmentId: string,
    patch: Partial<AssignmentDraft>,
  ) {
    // Genuinely new input -> new idempotency key; retrying identical form keeps same key
    clientRequestIdRef.current = crypto.randomUUID();
    setDrafts((prev) =>
      prev.map((d) =>
        d.assignmentId === assignmentId ? { ...d, ...patch } : d,
      ),
    );
  }

  function handleClose() {
    onClose();
    requestAnimationFrame(() => {
      restoreFocusTo.current?.focus();
    });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const items = drafts
      .map((d) => {
        const numeric = Number(d.value);
        const flagged = d.flaggedText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        return {
          assignmentId: d.assignmentId,
          inputMode: d.inputMode,
          value: Number.isFinite(numeric) ? numeric : 0,
          bookmark: d.bookmark.trim() || undefined,
          flaggedItems: flagged,
        };
      })
      .filter(
        (item) =>
          editingSession != null ||
          item.value > 0 ||
          item.inputMode === "cumulative",
      );

    if (items.length === 0) {
      setError(
        "Enter at least one completed item (added this session or total reached).",
      );
      return;
    }

    setSubmitting(true);
    try {
      let res: CeSessionMutationResponse;
      if (editingSession) {
        res = await correctCeSession(editingSession.id, {
          clientRequestId: clientRequestIdRef.current,
          note: note.trim() || undefined,
          items,
        });
      } else {
        res = await logCeSession({
          chapterId,
          actualDate,
          manualConfidence: confidence ? Number(confidence) : undefined,
          note: note.trim() || undefined,
          clientRequestId: clientRequestIdRef.current,
          items,
        });
      }
      // New key for next genuinely new action
      clientRequestIdRef.current = crypto.randomUUID();
      onSaved(res);
      handleClose();
    } catch (err) {
      if (err instanceof ApiError && err.code === "unauthorized") {
        onUnauthorized();
        return;
      }
      // Keep entered values intact so owner can fix or retry with the SAME clientRequestId
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save progress. Your entries were preserved; try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end lg:items-center lg:justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={editingSession ? "Correct study session" : "Log progress"}
    >
          <motion.button
            type="button"
            aria-label="Close progress panel"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={MOTION_TRANSITIONS.stateChange}
            onClick={handleClose}
            className="fixed inset-0 bg-on-surface/25"
          />

          <motion.div
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={MOTION_TRANSITIONS.surfaceEnter}
            className="relative z-10 w-full lg:w-[440px] lg:h-full max-h-[90vh] lg:max-h-none overflow-y-auto bg-surface border-t lg:border-t-0 lg:border-l border-outline-variant rounded-t-xl lg:rounded-none p-5 lg:p-6 flex flex-col gap-5"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-outline-variant">
              <div>
                <p className="text-[12px] text-on-surface-variant">
                  {editingSession ? "Correct previous session" : "Log study burst"}
                </p>
                <h2 className="font-display text-[26px] leading-[1.15] text-on-surface">
                  {chapterTitle}
                </h2>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={handleClose}
                aria-label="Close progress panel"
                className="w-10 h-10 inline-flex items-center justify-center rounded text-on-surface hover:bg-surface-container"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {!editingSession && (
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1 text-[12px] text-on-surface-variant">
                    <span>Study date</span>
                    <input
                      type="date"
                      value={actualDate}
                      onChange={(e) => {
                        clientRequestIdRef.current = crypto.randomUUID();
                        setActualDate(e.target.value);
                      }}
                      required
                      className="rounded border border-outline-variant bg-surface px-3 py-2 text-[13px] text-on-surface"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-[12px] text-on-surface-variant">
                    <span>Confidence (1–5)</span>
                    <select
                      value={confidence}
                      onChange={(e) => {
                        clientRequestIdRef.current = crypto.randomUUID();
                        setConfidence(e.target.value);
                      }}
                      className="rounded border border-outline-variant bg-surface px-3 py-2 text-[13px] text-on-surface"
                    >
                      <option value="">Unchanged</option>
                      <option value="1">1 · Very shaky</option>
                      <option value="2">2 · Shaky</option>
                      <option value="3">3 · Developing</option>
                      <option value="4">4 · Steady</option>
                      <option value="5">5 · Exam-ready</option>
                    </select>
                  </label>
                </div>
              )}

              {drafts.map((draft) => {
                const assignment = assignments.find(
                  (a) => a.id === draft.assignmentId,
                );
                if (!assignment) return null;
                return (
                  <div
                    key={assignment.id}
                    className="rounded border border-outline-variant bg-surface-container/40 p-3.5 flex flex-col gap-3"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[13px] font-medium text-on-surface">
                        {assignment.resourceName}
                      </span>
                      <span className="text-[12px] text-on-surface-variant tabular-nums">
                        Current: {assignment.completedCount}/
                        {assignment.targetCount}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="flex flex-col gap-1 text-[11px] text-on-surface-variant">
                        <span>Entry mode</span>
                        <select
                          aria-label={`${assignment.resourceName} entry mode`}
                          value={draft.inputMode}
                          onChange={(e) =>
                            updateDraft(assignment.id, {
                              inputMode: e.target.value as
                                | "delta"
                                | "cumulative",
                            })
                          }
                          className="rounded border border-outline-variant bg-surface px-2.5 py-2 text-[13px] text-on-surface"
                        >
                          <option value="delta">Added this session</option>
                          <option value="cumulative">Total reached</option>
                        </select>
                      </label>
                      <label className="flex flex-col gap-1 text-[11px] text-on-surface-variant">
                        <span>
                          {draft.inputMode === "delta"
                            ? "Count added"
                            : "Total reached"}
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={assignment.targetCount}
                          aria-label={`${assignment.resourceName} count`}
                          value={draft.value}
                          onChange={(e) =>
                            updateDraft(assignment.id, {
                              value: e.target.value,
                            })
                          }
                          className="rounded border border-outline-variant bg-surface px-2.5 py-2 text-[13px] text-on-surface tabular-nums"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="flex flex-col gap-1 text-[11px] text-on-surface-variant">
                        <span>Bookmark</span>
                        <input
                          type="text"
                          value={draft.bookmark}
                          placeholder="e.g. Q19"
                          onChange={(e) =>
                            updateDraft(assignment.id, {
                              bookmark: e.target.value,
                            })
                          }
                          className="rounded border border-outline-variant bg-surface px-2.5 py-2 text-[13px] text-on-surface"
                        />
                      </label>
                      <label className="flex flex-col gap-1 text-[11px] text-on-surface-variant">
                        <span>Retry flags</span>
                        <input
                          type="text"
                          value={draft.flaggedText}
                          placeholder="e.g. Q16, Q18"
                          onChange={(e) =>
                            updateDraft(assignment.id, {
                              flaggedText: e.target.value,
                            })
                          }
                          className="rounded border border-outline-variant bg-surface px-2.5 py-2 text-[13px] text-on-surface"
                        />
                      </label>
                    </div>
                  </div>
                );
              })}

              <label className="flex flex-col gap-1 text-[12px] text-on-surface-variant">
                <span>Session note</span>
                <input
                  type="text"
                  value={note}
                  placeholder="Optional study note"
                  onChange={(e) => {
                    clientRequestIdRef.current = crypto.randomUUID();
                    setNote(e.target.value);
                  }}
                  className="rounded border border-outline-variant bg-surface px-3 py-2 text-[13px] text-on-surface"
                />
              </label>

              {error && (
                <div
                  role="alert"
                  className="rounded border border-outline-variant bg-surface-container p-3 text-[13px] text-on-surface"
                >
                  {error}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2.5 rounded border border-outline-variant text-[13px] font-medium text-on-surface hover:bg-surface-container"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded bg-primary text-on-primary text-[13px] font-medium disabled:opacity-60"
                >
                  {submitting
                    ? "Saving..."
                    : editingSession
                      ? "Save correction"
                      : "Save study burst"}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
  );
}
