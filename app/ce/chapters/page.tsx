import { AuthGate } from "@/components/auth/AuthGate";
import { CeChaptersRevisionView } from "@/components/ce/CeChaptersRevisionView";

export default function CeChaptersPage() {
  return (
    <AuthGate>
      <CeChaptersRevisionView />
    </AuthGate>
  );
}
