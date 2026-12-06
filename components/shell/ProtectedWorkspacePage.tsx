"use client";

import { useState } from "react";
import { AuthGate } from "@/components/auth/AuthGate";
import { useAuth } from "@/components/auth/AuthProvider";
import { AppShell } from "@/components/shell/AppShell";
import { WorkspacePlaceholder } from "@/components/shell/WorkspacePlaceholder";

interface ProtectedWorkspacePageProps {
  title: string;
  phase: string;
  summary: string;
}

function ProtectedWorkspaceInner({
  title,
  phase,
  summary,
}: ProtectedWorkspacePageProps) {
  const { signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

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
      <WorkspacePlaceholder title={title} phase={phase} summary={summary} />
    </AppShell>
  );
}

export function ProtectedWorkspacePage(props: ProtectedWorkspacePageProps) {
  return (
    <AuthGate>
      <ProtectedWorkspaceInner {...props} />
    </AuthGate>
  );
}
