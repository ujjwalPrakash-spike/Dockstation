import { AppShell } from "@/components/shell/AppShell";
import { WorkspacePlaceholder } from "@/components/shell/WorkspacePlaceholder";

export default function PlacementPage() {
  return (
    <AppShell>
      <WorkspacePlaceholder
        title="Placement Prep"
        phase="Phase 9"
        summary="Striver sheet tracking, multi-attempt bursts, independent revisits, and four-month pace forecasting arrive in Phase 9."
      />
    </AppShell>
  );
}
