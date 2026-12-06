import { AuthGate } from "@/components/auth/AuthGate";
import { PlacementPrepView } from "@/components/placement/PlacementPrepView";

export default function PlacementPage() {
  return (
    <AuthGate>
      <PlacementPrepView />
    </AuthGate>
  );
}
