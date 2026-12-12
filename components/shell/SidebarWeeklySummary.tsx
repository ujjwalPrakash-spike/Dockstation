"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getWeeklyReview, type WeeklyReviewResponse } from "@/lib/api";
import { formatIsoDate } from "@/lib/format";

function MeterBar({
  value,
  max,
  label,
}: {
  value: number;
  max: number;
  label: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      className="w-full h-1.5 rounded-full bg-surface border border-outline-variant/60 overflow-hidden"
    >
      <div
        className="h-full rounded-full bg-primary transition-[width] duration-300"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function SidebarWeeklySummary({
  initialSummary,
  tabIndex = 0,
}: {
  initialSummary?: WeeklyReviewResponse | null;
  tabIndex?: number;
}) {
  const [summary, setSummary] = useState<WeeklyReviewResponse | null>(
    initialSummary ?? null,
  );
  const [loading, setLoading] = useState(!initialSummary);

  useEffect(() => {
    if (initialSummary) {
      return;
    }
    let cancelled = false;
    getWeeklyReview(false)
      .then((res) => {
        if (!cancelled) {
          setSummary(res);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [initialSummary]);

  const activeSummary = initialSummary ?? summary;
  const isLoading = !initialSummary && loading;

  if (isLoading) {
    return (
      <div className="rounded-md border border-outline-variant bg-surface-container/50 p-3 text-[11px] text-on-surface-variant">
        Loading weekly summary…
      </div>
    );
  }

  if (!activeSummary) {
    return (
      <div className="rounded-md border border-outline-variant bg-surface-container/50 p-3 flex flex-col gap-1.5">
        <div className="text-[12px] font-medium text-on-surface">
          Weekly Summary
        </div>
        <p className="text-[11px] text-on-surface-variant">
          Open Hagen to generate this week&apos;s briefing.
        </p>
        <Link
          href="/hagen"
          tabIndex={tabIndex}
          className="text-[11px] font-medium text-primary underline underline-offset-4"
        >
          Open Hagen →
        </Link>
      </div>
    );
  }

  const ceDone = activeSummary.ce.chapterProgress.firstPassCompleted;
  const ceTotal = activeSummary.ce.chapterProgress.totalChapters;
  const dsaDone = activeSummary.placement.uniqueSolvedCount;
  const dsaTotal = activeSummary.placement.totalProblems;
  const slack = activeSummary.overall?.usableSlackDays;
  const nextDecision = activeSummary.overall?.nextDecision;

  return (
    <section
      aria-label="Weekly summary"
      className="rounded-md border border-outline-variant bg-surface-container/60 p-3 flex flex-col gap-2.5"
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[12px] font-medium text-on-surface">
          Weekly Summary
        </span>
        <span className="text-[10px] text-on-surface-variant tabular-nums">
          {formatIsoDate(activeSummary.asOfDate)}
        </span>
      </div>

      {/* CE Meter */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between text-[11px] tabular-nums">
          <span className="text-on-surface font-medium">
            CE · {ceDone}/{ceTotal} ch
          </span>
          <span className="text-[10px] text-on-surface-variant capitalize">
            {activeSummary.ce.verdict.replace(/_/g, " ")}
          </span>
        </div>
        <MeterBar
          value={ceDone}
          max={Math.max(1, ceTotal)}
          label="Civil Engineering chapters completed"
        />
      </div>

      {/* DSA Meter */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between text-[11px] tabular-nums">
          <span className="text-on-surface font-medium">
            DSA · {dsaDone}/{dsaTotal}
          </span>
          <span className="text-[10px] text-on-surface-variant">
            {activeSummary.placement.recentPacePerWeek}/wk
          </span>
        </div>
        <MeterBar
          value={dsaDone}
          max={Math.max(1, dsaTotal)}
          label="Placement problems solved"
        />
      </div>

      {/* Social & Buffer */}
      <div className="flex items-center justify-between text-[11px] text-on-surface-variant tabular-nums pt-0.5 border-t border-outline-variant/60">
        <span>
          Social · {activeSummary.social.confirmedPlansCount} plan
          {activeSummary.social.confirmedPlansCount === 1 ? "" : "s"}
        </span>
        {slack != null && <span>{slack}d buffer</span>}
      </div>

      {nextDecision && (
        <p className="text-[11px] leading-[15px] text-on-surface-variant line-clamp-2">
          {nextDecision}
        </p>
      )}

      <Link
        href="/hagen"
        tabIndex={tabIndex}
        className="text-[11px] font-medium text-primary hover:underline underline-offset-4"
      >
        Full Hagen briefing →
      </Link>
    </section>
  );
}
