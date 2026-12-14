import type { ReactNode } from "react";

/** The frame is drawn by AppShell, from the routes that need it. */
export default function AppGroupLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
