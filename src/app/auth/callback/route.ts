import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { NEXT_PATH_COOKIE } from "@/lib/cookies";
import { isSupabaseConfigured } from "@/lib/env/public";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { safeRedirectPath } from "@/modules/auth";

const OTP_TYPES = ["email", "magiclink", "signup"] as const;

/**
 * Completes sign-in from the emailed link. Accepts `code` (Supabase's default templates) and
 * `token_hash` (custom templates, once an email provider is connected).
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const tokenHash = params.get("token_hash");
  const type = OTP_TYPES.find((value) => value === params.get("type"));
  const failed = NextResponse.redirect(new URL("/sign-in?error=link", request.url));
  if (!isSupabaseConfigured()) return failed;

  const supabase = await createSupabaseServerClient();
  const result = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash && type
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
      : null;
  if (!result || result.error) return failed;

  const cookieStore = await cookies();
  const next = safeRedirectPath(cookieStore.get(NEXT_PATH_COOKIE)?.value);
  cookieStore.delete(NEXT_PATH_COOKIE);
  return NextResponse.redirect(new URL(next, request.url));
}
