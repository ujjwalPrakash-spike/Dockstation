import { AuthGate } from "@/components/auth/AuthGate";
import { CalendarWorkspaceView } from "@/components/calendar/CalendarWorkspaceView";

export default function CeCalendarPage() {
  return (
    <AuthGate>
      <CalendarWorkspaceView mode="ce" />
    </AuthGate>
  );
}
