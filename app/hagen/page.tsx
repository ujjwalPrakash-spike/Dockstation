import { Suspense } from "react";
import { AuthGate } from "@/components/auth/AuthGate";
import { HagenBriefingView } from "@/components/hagen/HagenBriefingView";

export default function HagenPage() {
  return (
    <AuthGate>
      <Suspense fallback={null}>
        <HagenBriefingView />
      </Suspense>
    </AuthGate>
  );
}
