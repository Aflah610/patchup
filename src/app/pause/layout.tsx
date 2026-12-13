import { MotionProvider } from "@/components/layout/MotionProvider";
import { PaidOnly } from "@/components/session/PaidOnly";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <MotionProvider>
      <PaidOnly>{children}</PaidOnly>
    </MotionProvider>
  );
}
