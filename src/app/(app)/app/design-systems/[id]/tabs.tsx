"use client";

import { SectionTabs } from "@/components/section-tabs";

const TABS = [
  { path: "", label: "Overview" },
  { path: "/import", label: "Import" },
  { path: "/components", label: "Components" },
  { path: "/tokens", label: "Tokens" },
  { path: "/documentation", label: "Documentation" },
  { path: "/settings", label: "Settings" },
];

export function DesignSystemTabs({ id }: { id: string }) {
  const base = `/app/design-systems/${id}`;
  return (
    <SectionTabs
      label="Design system"
      items={TABS.map((tab) => ({
        href: base + tab.path,
        label: tab.label,
        exact: tab.path === "",
      }))}
    />
  );
}
