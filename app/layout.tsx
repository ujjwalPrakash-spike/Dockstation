import type { Metadata } from "next";
import { AuthGate } from "@/components/auth/AuthGate";
import { AppShell } from "@/components/shell/AppShell";
import { MotionProvider } from "@/components/MotionProvider";
import { LenisProvider } from "@/components/LenisProvider";
import { AuthProvider } from "@/components/auth/AuthProvider";
import "./globals.css";
import "./fonts.css";

export const metadata: Metadata = {
  title: "Dockstation",
  description:
    "Field-notebook workspace for Civil Engineering, Placement Prep, Social Life, and Hagen.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col bg-surface text-on-surface font-body">
        <MotionProvider>
          <LenisProvider />
          <AuthProvider>
            <AuthGate>
              <AppShell>{children}</AppShell>
            </AuthGate>
          </AuthProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
