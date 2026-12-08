"use server";

import { cookies, headers } from "next/headers";
import { runAction } from "@/lib/action";
import type { ActionState } from "@/lib/action-state";
import { NEXT_PATH_COOKIE } from "@/lib/cookies";
import { safeRedirectPath, sendSignInLink } from "@/modules/auth";

export async function requestSignInLink(
  next: string,
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction(async () => {
    // Set by the hosting platform; only used to slow down abuse.
    const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    await sendSignInLink(formData.get("email"), ip);

    // Remembered here rather than in the emailed URL, which must match Supabase's allow list.
    (await cookies()).set(NEXT_PATH_COOKIE, safeRedirectPath(next), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 3600,
      path: "/",
    });
    return { message: "Check your email and open the link in this browser." };
  });
}
