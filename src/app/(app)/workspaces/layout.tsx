import type { ReactNode } from "react";
import { AppShell } from "../app-shell";

export default function WorkspacesLayout({ children }: { children: ReactNode }) {
  return <AppShell returnTo="/workspaces">{children}</AppShell>;
}
