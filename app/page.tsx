import { AuthGate } from "@/components/auth/AuthGate";
import { HomeView } from "@/components/home/HomeView";

export default function HomePage() {
  return (
    <AuthGate>
      <HomeView />
    </AuthGate>
  );
}
