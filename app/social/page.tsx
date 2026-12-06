import { AppShell } from "@/components/shell/AppShell";
import { WorkspacePlaceholder } from "@/components/shell/WorkspacePlaceholder";

export default function SocialPage() {
  return (
    <AppShell>
      <WorkspacePlaceholder
        title="Social Life"
        phase="Phase 9"
        summary="People-by-week timeline, private journal entries, follow-up promises, and confirmed plans arrive in Phase 9."
      />
    </AppShell>
  );
}
