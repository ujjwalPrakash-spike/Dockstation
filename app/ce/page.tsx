import { AuthGate } from "@/components/auth/AuthGate";
import { CeOverviewView } from "@/components/ce/CeOverviewView";

export default function CePage() {
  return (
    <AuthGate>
      <CeOverviewView />
    </AuthGate>
  );
}
