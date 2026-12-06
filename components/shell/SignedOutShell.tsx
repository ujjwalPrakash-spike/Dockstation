"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { MOTION_TRANSITIONS } from "@/lib/motion";

export function SignedOutShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-surface text-on-surface flex flex-col justify-between px-4 py-8 sm:px-8">
      <header className="max-w-md w-full mx-auto flex items-center justify-between pb-4 border-b border-outline-variant">
        <span className="font-display text-[26px] leading-[32px] text-on-surface">
          Dockstation
        </span>
        <span className="text-[13px] font-medium text-on-surface-variant">
          Field Notebook
        </span>
      </header>

      <main className="max-w-md w-full mx-auto my-auto py-8 flex flex-col gap-6">
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={MOTION_TRANSITIONS.surfaceEnter}
          className="flex justify-center"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/art/surveyor-theodolite.svg"
            alt="Engraved surveyor theodolite sketch"
            width={220}
            height={170}
            className="w-44 h-36 object-contain"
          />
        </motion.div>
        {children}
      </main>

      <footer className="max-w-md w-full mx-auto pt-4 border-t border-outline-variant text-[12px] text-on-surface-variant">
        Single-owner installation · Asia/Kolkata dates
      </footer>
    </div>
  );
}
