"use client";

import { motion } from "framer-motion";
import { useState, type FormEvent } from "react";
import { ApiError } from "@/lib/api";
import { MOTION_TRANSITIONS } from "@/lib/motion";
import { SignedOutShell } from "@/components/shell/SignedOutShell";
import { useAuth } from "./AuthProvider";

export function SignInView({
  initialNotice,
}: {
  initialNotice?: string | null;
}) {
  const { signIn } = useAuth();
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(initialNotice ?? null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!password || pending) return;
    setPending(true);
    setError(null);

    try {
      await signIn(password);
      setPassword("");
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "unauthorized") {
          setError("Incorrect password or installation is locked.");
        } else if (err.code === "throttled") {
          setError("Too many sign-in attempts. Wait a minute and try again.");
        } else if (err.code === "backend_unavailable") {
          setError(
            "Dockstation backend is unavailable. Start NestJS and try again.",
          );
        } else {
          setError(err.message);
        }
      } else {
        setError("Unable to sign in right now.");
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <SignedOutShell>
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-[32px] leading-[36px] tracking-[-0.25px] text-on-surface">
            Open your notebook
          </h1>
          <p className="text-[14px] leading-[20px] text-on-surface-variant">
            Enter your owner password to unlock Dockstation.
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="owner-password"
            className="text-[13px] leading-[18px] font-medium text-on-surface"
          >
            Owner password
          </label>
          <input
            id="owner-password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={pending}
            className="min-h-[48px] w-full rounded border border-outline-variant bg-surface px-3.5 py-2.5 text-[16px] text-on-surface placeholder:text-on-surface-variant/60"
            placeholder="••••••••••••"
          />
        </div>

        <div aria-live="polite" className="min-h-[20px]">
          {error && (
            <p
              role="alert"
              className="text-[13px] leading-[18px] font-medium text-error bg-surface-container rounded px-3 py-2"
            >
              {error}
            </p>
          )}
        </div>

        <motion.button
          type="submit"
          disabled={pending || !password}
          whileTap={{ scale: 0.98 }}
          transition={MOTION_TRANSITIONS.stateChange}
          className="min-h-[48px] w-full rounded bg-primary text-on-primary text-[14px] font-bold disabled:opacity-50 cursor-pointer"
        >
          {pending ? "Unlocking…" : "Unlock Dockstation"}
        </motion.button>
      </form>
    </SignedOutShell>
  );
}
