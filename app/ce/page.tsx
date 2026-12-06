import { AppShell } from "@/components/shell/AppShell";
import { WorkspacePlaceholder } from "@/components/shell/WorkspacePlaceholder";

export default function CePage() {
  return (
    <AppShell>
      <WorkspacePlaceholder
        title="Civil Engineering Prep"
        phase="Phase 8"
        summary="Full chapter inventory, study burst logging, session corrections, mock evidence, and revision scheduling arrive in Phase 8."
      />
    </AppShell>
  );
}
