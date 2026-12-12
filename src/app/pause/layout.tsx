import { MotionProvider } from "@/components/layout/MotionProvider";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <MotionProvider>{children}</MotionProvider>;
}
