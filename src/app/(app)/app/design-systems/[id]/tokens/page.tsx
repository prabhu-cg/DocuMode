import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TokensView } from "@/components/design-system/tokens-view";
import { loadDesignData } from "@/modules/design-systems";
import { loadDesignSystem } from "../../../context";

export const metadata: Metadata = { title: "Tokens" };

export default async function TokensPage({ params }: PageProps<"/app/design-systems/[id]/tokens">) {
  const { id } = await params;
  const { supabase } = await loadDesignSystem(id, `/app/design-systems/${id}/tokens`);
  const { tokens } = await loadDesignData(supabase, id);

  if (tokens.length === 0) {
    return (
      <Card className="items-start">
        <h2 className="font-sans text-title">No tokens yet</h2>
        <p className="text-muted-foreground">
          Variables and styles from your Figma file appear here once imported.
        </p>
        <Button asChild>
          <Link href={`/app/design-systems/${id}/import`}>Import from Figma</Link>
        </Button>
      </Card>
    );
  }

  return <TokensView tokens={tokens} />;
}
