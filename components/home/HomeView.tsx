"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { AppShell } from "@/components/shell/AppShell";
import { ApiError, getCeHome, type CeHomeResponse } from "@/lib/api";
import { MOTION_TRANSITIONS } from "@/lib/motion";

export function HomeView() {
  const { signOut, markExpired } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [data, setData] = useState<CeHomeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAndApplyHome = useCallback(
    async (isCancelled?: () => boolean) => {
      try {
        const res = await getCeHome();
        if (isCancelled?.()) return;
        setData(res);
        setError(null);
      } catch (err) {
        if (isCancelled?.()) return;
        if (err instanceof ApiError && err.code === "unauthorized") {
          markExpired();
          return;
        }
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load CE Home from backend.",
        );
      } finally {
        if (!isCancelled?.()) {
          setLoading(false);
        }
      }
    },
    [markExpired],
  );

  const loadHome = useCallback(async () => {
    setLoading(true);
    setError(null);
    await fetchAndApplyHome();
  }, [fetchAndApplyHome]);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      try {
        const res = await getCeHome();
        if (cancelled) return;
        setData(res);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.code === "unauthorized") {
          markExpired();
          return;
        }
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load CE Home from backend.",
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, [markExpired]);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <AppShell onSignOut={handleSignOut} signingOut={signingOut}>
      {/* Mobile shallow panoramic soil illustration matching home_phone/code.html */}
      <div className="lg:hidden -mx-4 -mt-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/art/soil-strata.svg"
          alt="Shallow cutaway of soil strata for Geotechnical Engineering"
          width={480}
          height={120}
          className="w-full h-24 object-cover"
        />
      </div>

      {loading ? (
        <section className="py-8">
          <p className="text-[14px] text-on-surface-variant">
            Loading your notebook…
          </p>
        </section>
      ) : error ? (
        <section className="bg-surface-container rounded-md p-6 flex flex-col gap-3">
          <h1 className="font-display text-[32px] leading-[36px] text-on-surface">
            Could not load Home
          </h1>
          <p className="text-[14px] text-error">{error}</p>
          <div>
            <button
              type="button"
              onClick={() => void loadHome()}
              className="min-h-[44px] px-5 py-2.5 rounded bg-primary text-on-primary text-[14px] font-bold"
            >
              Retry
            </button>
          </div>
        </section>
      ) : !data?.currentChapter ? (
        <section className="flex flex-col gap-4 pb-8 border-b border-outline-variant">
          <span className="text-[14px] font-bold text-on-surface-variant">
            Civil Engineering · Fresh installation
          </span>
          <h1 className="font-display text-[32px] leading-[36px] lg:text-[48px] lg:leading-[52px] tracking-[-0.25px] lg:tracking-[-0.5px] text-on-surface">
            No chapters scheduled yet
          </h1>
          <p className="text-[16px] leading-[24px] text-on-surface-variant max-w-xl">
            Your backend connection is live. Once you create a Base Plan and add
            your first CE chapter, its deadline and resume action will appear
            here.
          </p>
        </section>
      ) : (
        <section
          aria-labelledby="ce-chapter-heading"
          className="flex flex-col gap-4 pb-8 border-b border-outline-variant"
        >
          <span className="text-[14px] font-bold text-on-surface-variant">
            {data.currentChapter.subject} · {data.currentChapter.code}
          </span>

          <h1
            id="ce-chapter-heading"
            className="font-display text-[32px] leading-[36px] lg:text-[48px] lg:leading-[52px] tracking-[-0.25px] lg:tracking-[-0.5px] text-on-surface text-balance"
          >
            {data.currentChapter.title}
          </h1>

          <p className="text-[16px] leading-[22px] font-bold text-on-surface tabular-nums">
            {data.currentChapter.approvedDeadline ? (
              <>
                Finish chapter by{" "}
                <span className="underline decoration-outline-variant underline-offset-4">
                  {data.currentChapter.approvedDeadline}
                </span>
              </>
            ) : (
              "No approved deadline assigned yet"
            )}
          </p>

          <div className="pt-2">
            <motion.div
              whileTap={{ scale: 0.98 }}
              transition={MOTION_TRANSITIONS.stateChange}
              className="inline-block w-full lg:w-auto"
            >
              <Link
                href="/ce"
                className="w-full lg:w-auto inline-flex items-center justify-center px-6 py-3 min-h-[48px] rounded bg-primary text-on-primary text-[14px] font-bold"
              >
                {data.currentChapter.nextAction}
              </Link>
            </motion.div>
          </div>
        </section>
      )}

      {data && data.levels.length > 0 && (
        <section aria-label="CE Readiness Levels" className="flex flex-col gap-3">
          <h2 className="font-display text-[26px] leading-[32px] text-on-surface">
            Readiness overview
          </h2>
          <dl className="divide-y divide-outline-variant border-y border-outline-variant">
            {data.levels.map((lvl) => (
              <div
                key={lvl.level}
                className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1"
              >
                <dt className="text-[14px] font-bold text-on-surface">
                  {lvl.label}
                </dt>
                <dd className="text-[13px] text-on-surface-variant tabular-nums">
                  {lvl.basis}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </AppShell>
  );
}
