import { AuthGate } from "@/components/auth/AuthGate";
import { SocialLifeView } from "@/components/social/SocialLifeView";

export default function SocialPage() {
  return (
    <AuthGate>
      <SocialLifeView />
    </AuthGate>
  );
}
