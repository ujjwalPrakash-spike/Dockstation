import { AuthGate } from "@/components/auth/AuthGate";
import { CalendarWorkspaceView } from "@/components/calendar/CalendarWorkspaceView";

export default function CalendarPage() {
  return (
    <AuthGate>
      <CalendarWorkspaceView mode="overall" />
    </AuthGate>
  );
}
