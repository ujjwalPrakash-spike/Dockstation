"use client";

import { AlertTriangle, CheckCircle2, RefreshCw } from "lucide-react";
import { useRef, useState } from "react";
import {
  ApiError,
  approveHagenProposal,
  type HagenOptionSummary,
  type HagenProposalDetail,
} from "@/lib/api";
import { formatIsoDate } from "@/lib/format";

interface HagenPlanReviewProps {
  proposal: HagenProposalDetail;
  onApproved: () => Promise<void> | void;
  onRequestFreshPreview: () => void;
  onUnauthorized: () => void;
}

export function HagenPlanReview({
  proposal,
  onApproved,
  onRequestFreshPreview,
  onUnauthorized,
}: HagenPlanReviewProps) {
  const [busyOptionId, setBusyOptionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [staleMessage, setStaleMessage] = useState<string | null>(null);
  const [approvedNotice, setApprovedNotice] = useState<string | null>(null);
  const idempotencyKeysRef = useRef<Record<string, string>>({});

  function getOptionKey(optionId: string): string {
    const key = `${proposal.id}:${optionId}`;
    if (!idempotencyKeysRef.current[key]) {
      idempotencyKeysRef.current[key] = crypto.randomUUID();
    }
    return idempotencyKeysRef.current[key];
  }

  async function handleSelectOption(opt: HagenOptionSummary) {
    setBusyOptionId(opt.optionId);
    setError(null);
    setStaleMessage(null);
    setApprovedNotice(null);
    try {
      await approveHagenProposal(proposal.id, {
        optionId: opt.optionId,
        idempotencyKey: getOptionKey(opt.optionId),
        approvalReason: opt.label,
      });
      setApprovedNotice(
        opt.kind === "keep_current"
          ? "Kept current plan; proposal dismissed."
          : `Approved: ${opt.label}. Calendar and Weekly Review refreshed.`,
      );
      await onApproved();
    } catch (err) {
      if (err instanceof ApiError && err.code === "unauthorized") {
        onUnauthorized();
        return;
      }
      if (err instanceof ApiError && err.code === "conflict") {
        setStaleMessage(
          `This proposal is stale because plan facts changed since it was previewed (${err.message}). Request a fresh preview to see updated dates and slack.`,
        );
        return;
      }
      setError(
        err instanceof Error ? err.message : "Failed to apply proposal option.",
      );
    } finally {
      setBusyOptionId(null);
    }
  }

  const isResolved =
    proposal.status === "approved" || proposal.status === "dismissed";

  return (
    <section
      aria-labelledby="plan-review-heading"
      className="rounded border border-outline-variant bg-surface p-5 flex flex-col gap-4"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-outline-variant">
        <div>
          <p className="text-[12px] text-on-surface-variant">
            Plan Review · Proposal {proposal.status}
          </p>
          <h2
            id="plan-review-heading"
            className="font-display text-[28px] leading-[1.12] text-on-surface"
          >
            Compare schedule options
          </h2>
        </div>
        {proposal.selectedOptionId && (
          <span className="text-[12px] font-medium text-on-surface">
            Selected: {proposal.selectedOptionId}
          </span>
        )}
      </div>

      {approvedNotice && (
        <div
          role="status"
          className="rounded border border-primary bg-surface-container/60 p-3 text-[13px] text-on-surface flex items-center gap-2"
        >
          <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
          <span>{approvedNotice}</span>
        </div>
      )}

      {staleMessage && (
        <div
          role="alert"
          className="rounded border border-primary bg-surface-container p-4 flex flex-col gap-3 text-[13px] text-on-surface"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{staleMessage}</span>
          </div>
          <button
            type="button"
            onClick={onRequestFreshPreview}
            className="w-fit inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-primary text-on-primary text-[12px] font-medium"
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            <span>Request fresh preview</span>
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded border border-outline-variant bg-surface-container p-3 text-[13px] text-on-surface"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {proposal.options.map((opt) => {
          const isKeep = opt.kind === "keep_current";
          return (
            <div
              key={opt.optionId}
              className={`rounded p-4 flex flex-col justify-between gap-4 border ${
                isKeep
                  ? "border-outline-variant bg-surface-container/25"
                  : "border-primary bg-surface-container/50"
              }`}
            >
              <div className="flex flex-col gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-medium text-on-surface-variant uppercase">
                      {isKeep ? "No change" : "Schedule alternative"}
                    </span>
                    <h3 className="font-display text-[22px] leading-[1.15] text-on-surface mt-0.5">
                      {opt.label}
                    </h3>
                  </div>
                  <span className="text-[12px] font-medium text-on-surface tabular-nums shrink-0">
                    {opt.remainingBufferDays} buffer day
                    {opt.remainingBufferDays === 1 ? "" : "s"} left
                  </span>
                </div>

                {opt.datesFreed.length > 0 && (
                  <p className="text-[13px] text-on-surface tabular-nums">
                    Dates freed:{" "}
                    {opt.datesFreed.map((d) => formatIsoDate(d)).join(", ")}
                  </p>
                )}

                <p className="text-[12px] text-on-surface-variant tabular-nums">
                  Buffer consumed: {opt.bufferDaysConsumed}d · Remaining slack:{" "}
                  {opt.remainingBufferDays}d
                </p>

                {opt.movedMilestones.length > 0 ? (
                  <div className="pt-2 border-t border-outline-variant/60 flex flex-col gap-1">
                    <span className="text-[11px] font-medium text-on-surface-variant">
                      Downstream milestones moved
                    </span>
                    {opt.movedMilestones.map((m) => (
                      <div
                        key={m.code}
                        className="text-[12px] text-on-surface tabular-nums"
                      >
                        {m.title && `${m.title} · `}{formatIsoDate(m.fromDue)} →{" "}
                        <span className="font-medium">
                          {formatIsoDate(m.toDue)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[12px] text-on-surface-variant">
                    No milestones move.
                  </p>
                )}

                {opt.protectedConflicts.length > 0 && (
                  <div className="rounded border border-primary/60 bg-surface p-2.5 text-[12px] text-on-surface">
                    <strong>Protected target impact:</strong>{" "}
                    {opt.protectedConflicts.join(" ")}
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={busyOptionId !== null || isResolved}
                onClick={() => void handleSelectOption(opt)}
                className={`w-full sm:w-fit px-4 py-2.5 rounded text-[13px] font-medium disabled:opacity-55 ${
                  isKeep
                    ? "border border-outline-variant bg-surface text-on-surface hover:bg-surface-container"
                    : "bg-primary text-on-primary"
                }`}
              >
                {busyOptionId === opt.optionId
                  ? "Applying..."
                  : isKeep
                    ? "Keep current plan"
                    : opt.label}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
