import Link from "next/link";
import { Button } from "@/components/ui/button";
import { loadDesignSystem } from "../../context";
import { DesignSystemTabs } from "./tabs";

export default async function DesignSystemLayout({
  children,
  params,
}: LayoutProps<"/app/design-systems/[id]">) {
  const { id } = await params;
  const { designSystem } = await loadDesignSystem(id, `/app/design-systems/${id}`);
  return (
    <div>
      <Button asChild variant="link" size="xs" className="mb-3 px-0">
        <Link href="/app/design-systems">All design systems</Link>
      </Button>
      <h1 className="mb-6 text-headline break-words">{designSystem.name}</h1>
      <DesignSystemTabs id={id} />
      {children}
    </div>
  );
}
