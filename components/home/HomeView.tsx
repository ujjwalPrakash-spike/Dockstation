"use client";

import { motion } from "framer-motion";
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  Code2,
  Eye,
  EyeOff,
  ExternalLink,
  RefreshCw,
  Users,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { AppShell } from "@/components/shell/AppShell";
import { HagenQuickPanel } from "@/components/hagen/HagenQuickPanel";
import {
  ApiError,
  getCalendar,
  getCeChapterDetail,
  getCeHome,
  getSocialHome,
  getWeeklyReview,
  type CalendarResponse,
  type CeChapterDetail,
  type CeHomeResponse,
  type SocialHomeResponse,
  type WeeklyReviewResponse,
} from "@/lib/api";
import {
  addDaysIso,
  extractHttpUrl,
  formatConfidence,
  formatIsoDate,
  getTodayKolkataIso,
} from "@/lib/format";
import { MOTION_TRANSITIONS } from "@/lib/motion";
import { useFocusRevalidation } from "@/lib/useFocusRevalidation";

interface SectionState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

const INITIAL_SECTION = { data: null, loading: true, error: null };

export function HomeView() {
  const { signOut, markExpired } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [ladderOpen, setLadderOpen] = useState(false);
  const [mobileDetailsOpen, setMobileDetailsOpen] = useState(false);

  const [ceHome, setCeHome] = useState<SectionState<CeHomeResponse>>(INITIAL_SECTION);
  const [chapterDetail, setChapterDetail] = useState<CeChapterDetail | null>(null);
  const [weeklyReview, setWeeklyReview] =
    useState<SectionState<WeeklyReviewResponse>>(INITIAL_SECTION);
  const [socialHome, setSocialHome] =
    useState<SectionState<SocialHomeResponse>>(INITIAL_SECTION);
  const [calendar, setCalendar] =
    useState<SectionState<CalendarResponse>>(INITIAL_SECTION);
  const requestSeqRef = useRef(0);
  const privacyRef = useRef(privacy);
  useEffect(() => {
    privacyRef.current = privacy;
  }, [privacy]);

  const handleError = useCallback(
    (err: unknown, fallback: string): string | null => {
      if (err instanceof ApiError && err.code === "unauthorized") {
        markExpired();
        return null;
      }
      return err instanceof Error ? err.message : fallback;
    },
    [markExpired],
  );

  const fetchAllSections = useCallback(
    async (options?: { silent?: boolean; privacyFlag?: boolean }) => {
      const silent = options?.silent ?? false;
      const priv = options?.privacyFlag ?? privacy;
      const seq = ++requestSeqRef.current;
      const isStale = () =>
        seq !== requestSeqRef.current || priv !== privacyRef.current;

      if (!silent) {
        setCeHome((prev) => ({ ...prev, loading: true, error: null }));
        setWeeklyReview((prev) => ({ ...prev, loading: true, error: null }));
        setSocialHome((prev) => ({ ...prev, loading: true, error: null }));
        setCalendar((prev) => ({ ...prev, loading: true, error: null }));
      }

      const [ceRes, wrRes, socRes] = await Promise.allSettled([
        getCeHome(),
        getWeeklyReview(priv),
        getSocialHome(priv),
      ]);
      if (isStale()) return;

      let activeChapterId: string | null = null;
      if (ceRes.status === "fulfilled") {
        setCeHome({ data: ceRes.value, loading: false, error: null });
        activeChapterId = ceRes.value.currentChapter?.id ?? null;
      } else {
        const msg = handleError(ceRes.reason, "Unable to load CE Home.");
        if (msg) setCeHome((prev) => ({ ...prev, loading: false, error: msg }));
      }

      let weekStart = getTodayKolkataIso();
      if (wrRes.status === "fulfilled") {
        setWeeklyReview({ data: wrRes.value, loading: false, error: null });
        weekStart = wrRes.value.asOfDate || wrRes.value.weekStart;
      } else {
        const msg = handleError(
          wrRes.reason,
          "Unable to load Weekly Review summary.",
        );
        if (msg) {
          setWeeklyReview((prev) => ({ ...prev, loading: false, error: msg }));
        }
      }

      if (socRes.status === "fulfilled") {
        setSocialHome({ data: socRes.value, loading: false, error: null });
      } else {
        const msg = handleError(
          socRes.reason,
          "Unable to load Social Life summary.",
        );
        if (msg) {
          setSocialHome((prev) => ({ ...prev, loading: false, error: msg }));
        }
      }

      const [detailRes, calRes] = await Promise.allSettled([
        activeChapterId
          ? getCeChapterDetail(activeChapterId)
          : Promise.resolve(null),
        getCalendar(weekStart, addDaysIso(weekStart, 6), { privacy: priv }),
      ]);
      if (isStale()) return;

      if (detailRes.status === "fulfilled") {
        setChapterDetail(detailRes.value);
      } else {
        handleError(detailRes.reason, "Unable to load active chapter details.");
      }

      if (calRes.status === "fulfilled") {
        setCalendar({ data: calRes.value, loading: false, error: null });
      } else {
        const msg = handleError(
          calRes.reason,
          "Unable to load calendar horizon.",
        );
        if (msg) {
          setCalendar((prev) => ({ ...prev, loading: false, error: msg }));
        }
      }
    },
    [handleError, privacy],
  );

  useEffect(() => {
    const id = setTimeout(() => {
      void fetchAllSections({ silent: false, privacyFlag: privacy });
    }, 0);
    return () => clearTimeout(id);
  }, [fetchAllSections, privacy]);

  useFocusRevalidation(() => {
    void fetchAllSections({ silent: true, privacyFlag: privacy });
  }, true);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
    }
  }

  const currentChapter = ceHome.data?.currentChapter ?? null;
  const levels = ceHome.data?.levels ?? [];
  const syllabusLevel =
    levels.find((lvl) => lvl.level === "syllabus_completion") ?? levels[0] ?? null;

  const lectureAssignment = chapterDetail?.assignments.find(
    (a) => a.kind === "lectures",
  );
  const workbookAssignment = chapterDetail?.assignments.find(
    (a) => a.kind !== "lectures",
  );
  const flaggedItems =
    chapterDetail?.assignments.flatMap((a) => a.flaggedItems ?? []) ?? [];

  const resourceUrl =
    extractHttpUrl(currentChapter?.nextAction) ??
    extractHttpUrl(chapterDetail?.sourceReference);

  const dateLabel = weeklyReview.data?.asOfDate
    ? formatIsoDate(weeklyReview.data.asOfDate)
    : "Mon, 7 Dec";

  const placement = weeklyReview.data?.placement ?? null;
  const usableSlackDays = weeklyReview.data?.overall?.usableSlackDays ?? null;
  const totalChapters = weeklyReview.data?.ce.chapterProgress.totalChapters ?? 0;
  const completedChapters =
    weeklyReview.data?.ce.chapterProgress.firstPassCompleted ?? 0;

  return (
    <AppShell
      dateLabel={dateLabel}
      onSignOut={handleSignOut}
      signingOut={signingOut}
      weeklySummary={weeklyReview.data}
    >
      {/* Utility controls row: Privacy toggle & live revalidation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[12px] text-on-surface-variant">
          <span className="font-medium text-on-surface">The Week Ahead</span>
          {usableSlackDays != null && (
            <span className="tabular-nums">
              · {usableSlackDays} usable buffer day
              {usableSlackDays === 1 ? "" : "s"}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-pressed={privacy}
            onClick={() => setPrivacy((p) => !p)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded border text-[12px] font-medium transition-colors ${
              privacy
                ? "bg-surface-container border-primary text-on-surface"
                : "border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container/60"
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
              void fetchAllSections({ silent: false, privacyFlag: privacy })
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-outline-variant text-[12px] font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container/60 transition-colors"
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* UPPER HALF: CE Prep (Dominant Primary Goal) */}
      <section
        aria-labelledby="ce-chapter-heading"
        className="flex flex-col gap-4 pb-8 border-b border-outline-variant"
      >
        {ceHome.loading ? (
          <div className="py-8 text-[14px] text-on-surface-variant">
            Loading current CE chapter...
          </div>
        ) : ceHome.error ? (
          <div className="rounded border border-outline-variant bg-surface-container p-5 flex items-center justify-between gap-4">
            <p className="text-[14px] text-on-surface">{ceHome.error}</p>
            <button
              type="button"
              onClick={() =>
                void fetchAllSections({ silent: false, privacyFlag: privacy })
              }
              className="px-3 py-1.5 rounded border border-outline-variant bg-surface text-[13px] font-medium text-on-surface"
            >
              Retry
            </button>
          </div>
        ) : currentChapter ? (
          <>
            {/* Expandable 5-Level CE Ladder Trigger */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                aria-expanded={ladderOpen}
                aria-controls="ce-level-ladder"
                onClick={() => setLadderOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 text-[14px] font-medium text-on-surface-variant underline decoration-outline-variant underline-offset-4 hover:text-on-surface"
              >
                <span>
                  {currentChapter.subject} · Pass{" "}
                  {chapterDetail?.currentPass ?? 1} ·{" "}
                  {syllabusLevel?.label ?? "Initial Syllabus"}
                </span>
                <ChevronDown
                  className={`size-4 transition-transform ${
                    ladderOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>
              <span className="text-[12px] text-on-surface-variant tabular-nums">
                {currentChapter.code}
              </span>
            </div>

            {ladderOpen && (
              <div
                id="ce-level-ladder"
                className="bg-surface-container rounded p-4 flex flex-col gap-2"
              >
                {levels.map((lvl) => (
                  <div
                    key={lvl.level}
                    className="flex flex-wrap items-baseline justify-between gap-2 text-[13px]"
                  >
                    <span className="font-medium text-on-surface">
                      {lvl.label}
                    </span>
                    <span className="text-on-surface-variant">{lvl.basis}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  {currentChapter.isUpNext && currentChapter.approvedStartDate && (
                    <span className="w-fit px-2 py-0.5 rounded bg-surface-container text-[11px] font-medium text-on-surface tabular-nums">
                      Up next · Starts {formatIsoDate(currentChapter.approvedStartDate)}
                    </span>
                  )}
                  <h1
                    id="ce-chapter-heading"
                    className="font-display text-[38px] leading-[1.08] lg:text-[48px] lg:leading-[1.05] text-on-surface tracking-[-0.02em]"
                  >
                    {currentChapter.title}
                  </h1>
                  <p className="text-[16px] leading-[22px] text-on-surface tabular-nums">
                    Finish chapter by{" "}
                    <span className="font-medium underline decoration-outline-variant underline-offset-4">
                      {formatIsoDate(currentChapter.approvedDeadline)}
                    </span>
                  </p>
                </div>

                {/* Primary Truthful Action */}
                {(() => {
                  const hasStarted =
                    Boolean(currentChapter.hasStarted) ||
                    (chapterDetail?.sessions?.length ?? 0) > 0 ||
                    (lectureAssignment?.completedCount ?? 0) > 0 ||
                    (workbookAssignment?.completedCount ?? 0) > 0 ||
                    currentChapter.manualConfidence != null;
                  const primaryLabel = hasStarted
                    ? `Log progress · ${currentChapter.nextAction}`
                    : "Start chapter";

                  return (
                    <div className="flex flex-wrap items-center gap-3">
                      {hasStarted && resourceUrl ? (
                        <a
                          href={resourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded bg-primary text-on-primary text-[14px] font-medium hover:opacity-95 transition-opacity"
                        >
                          <span>{primaryLabel}</span>
                          <ExternalLink className="size-4" aria-hidden="true" />
                        </a>
                      ) : (
                        <Link
                          href={`/ce/chapters/${currentChapter.id}`}
                          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded bg-primary text-on-primary text-[14px] font-medium hover:opacity-95 transition-opacity"
                        >
                          <span>{primaryLabel}</span>
                          <ArrowRight className="size-4" aria-hidden="true" />
                        </Link>
                      )}
                      {hasStarted && (
                        <Link
                          href={`/ce/chapters/${currentChapter.id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-[13px] font-medium text-on-surface underline decoration-outline-variant underline-offset-4 hover:decoration-primary"
                        >
                          <span>Chapter resources &amp; logs</span>
                        </Link>
                      )}
                    </div>
                  );
                })()}

                {/* Overall Level Progress (distinct from chapter counts) */}
                <div className="flex flex-col gap-1.5 pt-1">
                  <div className="flex items-center justify-between text-[13px] tabular-nums">
                    <span className="text-on-surface-variant">
                      Overall level progress · {syllabusLevel?.label ?? "Initial Syllabus"}{" "}
                      {totalChapters > 0
                        ? `(${completedChapters} of ${totalChapters} chapters)`
                        : ""}
                    </span>
                    <span className="font-medium text-on-surface">
                      {syllabusLevel?.progressPercent != null
                        ? `${syllabusLevel.progressPercent}%`
                        : "—"}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-surface-container overflow-hidden">
                    <motion.div
                      className="h-full rounded-full bg-primary"
                      initial={false}
                      animate={{
                        width: `${Math.min(100, Math.max(0, syllabusLevel?.progressPercent ?? 0))}%`,
                      }}
                      transition={MOTION_TRANSITIONS.stateChange}
                    />
                  </div>
                </div>

                {/* Desktop inline chapter counts (distinct from overall level) */}
                <div className="hidden md:grid grid-cols-3 gap-4 pt-2 border-t border-outline-variant/60 text-[13px] tabular-nums">
                  <div>
                    <div className="text-on-surface-variant text-[12px]">
                      Lectures
                    </div>
                    <div className="font-medium text-on-surface mt-0.5">
                      {!lectureAssignment
                        ? "—"
                        : lectureAssignment.completedCount === 0
                          ? "Not started"
                          : lectureAssignment.targetCount <= 1
                            ? lectureAssignment.completedCount >= lectureAssignment.targetCount
                              ? "Completed"
                              : "In progress"
                            : `${lectureAssignment.completedCount}/${lectureAssignment.targetCount} complete`}
                    </div>
                  </div>
                  <div>
                    <div className="text-on-surface-variant text-[12px]">
                      Practice
                    </div>
                    <div className="font-medium text-on-surface mt-0.5">
                      {!workbookAssignment
                        ? "—"
                        : workbookAssignment.completedCount === 0
                          ? workbookAssignment.bookmark
                            ? `Bookmark: ${workbookAssignment.bookmark}`
                            : "Not started"
                          : workbookAssignment.targetCount <= 1
                            ? workbookAssignment.bookmark
                              ? `Completed · ${workbookAssignment.bookmark}`
                              : "Completed"
                            : `${workbookAssignment.completedCount}/${workbookAssignment.targetCount}${workbookAssignment.nextSequentialItem ? ` (${workbookAssignment.nextSequentialItem})` : ""}`}
                    </div>
                  </div>
                  <div>
                    <div className="text-on-surface-variant text-[12px]">
                      Confidence
                    </div>
                    <div className="font-medium text-on-surface mt-0.5">
                      {currentChapter.manualConfidence != null
                        ? `My confidence · ${currentChapter.manualConfidence}/5`
                        : "Unrated"}
                    </div>
                  </div>
                </div>

                {/* Collapsed Chapter Description & Sources (calm by default) */}
                {chapterDetail?.syllabusScope && (
                  <details className="pt-1 text-[13px] text-on-surface-variant">
                    <summary className="cursor-pointer font-medium text-on-surface underline decoration-outline-variant underline-offset-4 w-fit">
                      Chapter description &amp; sources
                    </summary>
                    <div className="mt-2 rounded border border-outline-variant/60 bg-surface-container/30 p-3 flex flex-col gap-1.5">
                      <p className="text-on-surface">{chapterDetail.syllabusScope}</p>
                      {chapterDetail.assignments
                        .filter((a) => a.itemRange)
                        .map((a) => (
                          <p key={a.id} className="text-[12px] text-on-surface-variant">
                            <span className="font-medium text-on-surface">
                              {a.resourceName}:
                            </span>{" "}
                            {a.itemRange}
                          </p>
                        ))}
                    </div>
                  </details>
                )}

                {/* Phone disclosure for detailed chapter counts */}
                <div className="md:hidden flex flex-col gap-2">
                  <button
                    type="button"
                    aria-expanded={mobileDetailsOpen}
                    aria-controls="mobile-chapter-details"
                    onClick={() => setMobileDetailsOpen((v) => !v)}
                    className="w-full min-h-[44px] flex items-center justify-between text-left text-[13px] font-medium text-on-surface-variant hover:text-on-surface"
                  >
                    <span className="underline decoration-outline-variant underline-offset-4">
                      Chapter details (lectures, practice &amp; confidence)
                    </span>
                    <ChevronDown
                      className={`size-4 transition-transform ${
                        mobileDetailsOpen ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {mobileDetailsOpen && (
                    <div
                      id="mobile-chapter-details"
                      className="bg-surface-container rounded p-4 flex flex-col gap-2.5 text-[13px] tabular-nums"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-on-surface-variant">Lectures</span>
                        <span className="font-medium text-on-surface">
                          {!lectureAssignment
                            ? "—"
                            : lectureAssignment.completedCount === 0
                              ? "Not started"
                              : lectureAssignment.targetCount <= 1
                                ? "Completed"
                                : `${lectureAssignment.completedCount}/${lectureAssignment.targetCount} complete`}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-on-surface-variant">Practice</span>
                        <span className="font-medium text-on-surface">
                          {!workbookAssignment
                            ? "—"
                            : workbookAssignment.completedCount === 0
                              ? workbookAssignment.bookmark
                                ? `Bookmark: ${workbookAssignment.bookmark}`
                                : "Not started"
                              : workbookAssignment.targetCount <= 1
                                ? "Completed"
                                : `${workbookAssignment.completedCount}/${workbookAssignment.targetCount}${workbookAssignment.nextSequentialItem ? ` · Next ${workbookAssignment.nextSequentialItem}` : ""}`}
                        </span>
                      </div>
                      {flaggedItems.length > 0 && (
                        <div className="flex items-center justify-between">
                          <span className="text-on-surface-variant">Retry flags</span>
                          <span className="font-medium text-on-surface">
                            {flaggedItems.join(", ")}
                          </span>
                        </div>
                      )}
                      <div className="flex items-center justify-between">
                        <span className="text-on-surface-variant">Confidence</span>
                        <span className="font-medium text-on-surface">
                          {formatConfidence(currentChapter.manualConfidence)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Desktop Chapter Plate Illustration */}
              <div className="hidden lg:flex lg:col-span-5 justify-end">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={MOTION_TRANSITIONS.surfaceEnter}
                  className="w-full max-w-[290px]"
                >
                  <Image
                    src="/art/chapter-plate.svg"
                    alt="Geotechnical strata and Mohr-Coulomb survey plate"
                    width={280}
                    height={210}
                    priority
                    className="w-full h-auto"
                  />
                </motion.div>
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-[13px] font-medium text-on-surface-variant">
              Civil Engineering · Fresh installation
            </p>
            <h1
              id="ce-chapter-heading"
              className="font-display text-[36px] leading-[1.08] lg:text-[48px] text-on-surface"
            >
              No chapters scheduled yet
            </h1>
            <p className="text-[14px] leading-[22px] text-on-surface-variant max-w-xl">
              Your backend connection is live. Once you create a Base Plan and add
              your first CE chapter, its deadline and next action will appear here.
            </p>
          </div>
        )}
      </section>

      {/* LOWER HALF: Placement Prep & Social Life Summaries */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-8 border-b border-outline-variant">
        {/* Placement Prep Card */}
        <article
          aria-labelledby="home-placement-heading"
          className="flex flex-col gap-3 justify-between"
        >
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2">
                <Code2
                  className="size-4 text-on-surface-variant"
                  aria-hidden="true"
                />
                <h2
                  id="home-placement-heading"
                  className="font-display text-[24px] leading-[1.15] text-on-surface"
                >
                  Placement Prep
                </h2>
              </div>
              <Link
                href="/placement"
                className="text-[12px] font-medium text-on-surface underline decoration-outline-variant underline-offset-4"
              >
                Open sheet
              </Link>
            </div>

            {weeklyReview.loading ? (
              <p className="text-[13px] text-on-surface-variant">
                Loading placement summary...
              </p>
            ) : weeklyReview.error ? (
              <p className="text-[13px] text-on-surface-variant">
                Placement summary unavailable ({weeklyReview.error}).
              </p>
            ) : placement ? (
              <div className="flex flex-col gap-1.5 text-[14px] tabular-nums">
                <p className="text-on-surface font-medium">
                  {placement.uniqueSolvedCount} of {placement.totalProblems}{" "}
                  unique problems solved
                </p>
                <p className="text-[13px] text-on-surface-variant">
                  {placement.forecastStatus === "projected" &&
                  placement.estimatedFinishDate
                    ? `Projected finish: ${formatIsoDate(placement.estimatedFinishDate)} (${placement.recentPacePerWeek}/wk vs ${placement.requiredPacePerWeek}/wk needed)`
                    : `Forecast: ${placement.forecastStatus.replace(/_/g, " ")}`}
                </p>
                {placement.nextMilestone && (
                  <p className="text-[13px] text-on-surface-variant">
                    Companion task: {placement.nextMilestone.title} (
                    {placement.nextMilestone.status})
                  </p>
                )}
              </div>
            ) : (
              <p className="text-[13px] text-on-surface-variant">
                No placement sheet configured yet.
              </p>
            )}
          </div>
        </article>

        {/* Social Life Card */}
        <article
          aria-labelledby="home-social-heading"
          className="flex flex-col gap-3 justify-between md:border-l md:border-outline-variant md:pl-6"
        >
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2">
                <Users
                  className="size-4 text-on-surface-variant"
                  aria-hidden="true"
                />
                <h2
                  id="home-social-heading"
                  className="font-display text-[24px] leading-[1.15] text-on-surface"
                >
                  Social Life
                </h2>
              </div>
              <Link
                href="/social"
                className="text-[12px] font-medium text-on-surface underline decoration-outline-variant underline-offset-4"
              >
                Open board
              </Link>
            </div>

            {socialHome.loading ? (
              <p className="text-[13px] text-on-surface-variant">
                Loading social summary...
              </p>
            ) : socialHome.error ? (
              <p className="text-[13px] text-on-surface-variant">
                Social summary unavailable ({socialHome.error}).
              </p>
            ) : socialHome.data ? (
              <div className="flex flex-col gap-1.5 text-[14px]">
                <p className="text-on-surface font-medium">
                  {socialHome.data.pinnedPerson
                    ? `Pinned: ${socialHome.data.pinnedPerson.name}`
                    : "Quiet week · no pinned contact"}
                </p>
                <p className="text-[13px] text-on-surface-variant tabular-nums">
                  {socialHome.data.openFollowUpCount} open follow-up
                  {socialHome.data.openFollowUpCount === 1 ? "" : "s"}
                </p>
                <p className="text-[13px] text-on-surface-variant">
                  {socialHome.data.nextConfirmedPlan
                    ? `Confirmed: ${socialHome.data.nextConfirmedPlan.description} (${formatIsoDate(socialHome.data.nextConfirmedPlan.scheduledDate)})`
                    : "No confirmed social plans this week"}
                </p>
              </div>
            ) : (
              <p className="text-[13px] text-on-surface-variant">
                No social entries yet.
              </p>
            )}
          </div>
        </article>
      </section>

      {/* HAGEN IN MAIN PANEL */}
      <HagenQuickPanel
        onMutationComplete={() =>
          void fetchAllSections({ silent: true, privacyFlag: privacy })
        }
        onUnauthorized={markExpired}
      />

      {/* THE WEEK AHEAD STRIP */}
      <section aria-labelledby="week-ahead-heading" className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-2">
            <CalendarDays
              className="size-4 text-on-surface-variant"
              aria-hidden="true"
            />
            <h2
              id="week-ahead-heading"
              className="font-display text-[24px] leading-[1.15] text-on-surface"
            >
              The Week Ahead
            </h2>
          </div>
          <Link
            href="/calendar"
            className="text-[12px] font-medium text-on-surface underline decoration-outline-variant underline-offset-4"
          >
            Full calendar
          </Link>
        </div>

        {calendar.loading ? (
          <p className="text-[13px] text-on-surface-variant">
            Loading week agenda...
          </p>
        ) : calendar.error ? (
          <p className="text-[13px] text-on-surface-variant">
            Calendar unavailable ({calendar.error}).
          </p>
        ) : calendar.data && calendar.data.days.length > 0 ? (
          <div className="relative pt-2">
            <div
              className="hidden lg:block absolute top-4 inset-x-0 h-px bg-primary"
              aria-hidden="true"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 relative">
              {calendar.data.days.slice(0, 4).map((day) => {
                const isProtected =
                  day.purpose === "contingency" ||
                  day.socialItems.length > 0;
                const hasStudy = day.items.length > 0;
                const primaryTitle =
                  day.socialItems[0]?.description ??
                  day.items[0]?.title ??
                  (day.remainingUnits > 0 ? "Open day" : "Unavailable");
                const extraCount =
                  day.items.length + day.socialItems.length - 1;
                const subtitle =
                  day.purpose === "contingency"
                    ? "Contingency buffer"
                    : day.socialItems.length > 0
                      ? "Confirmed plan"
                      : hasStudy
                        ? extraCount > 0
                          ? `+${extraCount} more · Study block`
                          : "Study block"
                        : day.remainingUnits > 0
                          ? "Keep free · Open"
                          : "No study planned";

                return (
                  <div key={day.date} className="flex flex-col gap-1.5">
                    <div className="h-4 flex items-center">
                      <span
                        className={`w-3 h-3 rounded-full shrink-0 ${
                          isProtected
                            ? "bg-primary"
                            : hasStudy
                              ? "border-2 border-primary bg-surface-container"
                              : "border-2 border-primary bg-surface"
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                    <span className="text-[13px] font-medium text-on-surface pt-1 tabular-nums">
                      {formatIsoDate(day.date)}
                    </span>
                    <span className="text-[15px] font-medium text-on-surface leading-snug">
                      {primaryTitle}
                    </span>
                    <span className="text-[13px] text-on-surface-variant">
                      {subtitle}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <p className="text-[13px] text-on-surface-variant">
            No capacity horizon defined for this week.
          </p>
        )}
      </section>
    </AppShell>
  );
}
