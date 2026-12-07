import { NextResponse } from "next/server";

/** Liveness only. Deliberately reveals nothing about configuration or dependencies. */
export function GET() {
  return NextResponse.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
}
