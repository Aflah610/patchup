import { AppShell } from "@/components/layout/AppShell";
import { MotionProvider } from "@/components/layout/MotionProvider";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <MotionProvider>
      <AppShell>{children}</AppShell>
    </MotionProvider>
  );
}
