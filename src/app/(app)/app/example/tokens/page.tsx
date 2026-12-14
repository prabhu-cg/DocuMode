import type { Metadata } from "next";
import { TokensView } from "@/components/design-system/tokens-view";
import { exampleDesignData } from "@/modules/example";
import { loadApp } from "../../context";

export const metadata: Metadata = { title: "Example tokens" };

export default async function ExampleTokensPage() {
  await loadApp("/app/example/tokens");
  return <TokensView tokens={exampleDesignData().tokens} />;
}
