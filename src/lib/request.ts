import "server-only";
import { headers } from "next/headers";

/** Set by the hosting platform. Used only to slow down abuse, never to identify anyone. */
export async function clientIp(): Promise<string> {
  return (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}
