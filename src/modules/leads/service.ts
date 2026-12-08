import "server-only";
import { createHash } from "node:crypto";
import { after } from "next/server";
import { dbError } from "@/lib/db";
import { isSupabaseConfigured } from "@/lib/env/public";
import { AppError, parseInput } from "@/lib/errors";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { notifyContactMessage } from "./notify";
import { ContactInput, WaitlistInput } from "./schema";

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

interface Submitter {
  ip: string;
  /** Contents of the hidden field. */
  honeypot: unknown;
}

function assertAcceptable({ honeypot }: Submitter): void {
  if (!isSupabaseConfigured()) {
    throw new AppError("internal", "This form is not available right now");
  }
  // Refused openly: pretending to accept would risk misleading a real person.
  if (typeof honeypot === "string" && honeypot !== "") {
    throw new AppError("validation_failed", "Your submission looked automated and was not sent");
  }
}

const isDuplicate = (error: { code?: string }) => error.code === "23505";

/** Joining twice is fine: the address is on the list either way. */
export async function joinWaitlist(input: unknown, submitter: Submitter): Promise<void> {
  assertAcceptable(submitter);
  const entry = parseInput(WaitlistInput, input);
  await enforceRateLimit("waitlist", sha256(submitter.ip));

  const { error } = await createSupabaseAdminClient().from("waitlist_entries").insert(entry);
  if (error && !isDuplicate(error)) throw dbError(error);
}

export async function submitContact(
  input: unknown,
  submitter: Submitter,
): Promise<"received" | "duplicate"> {
  assertAcceptable(submitter);
  const message = parseInput(ContactInput, input);
  await enforceRateLimit("contactByIp", sha256(submitter.ip));
  await enforceRateLimit("contact", sha256(message.email));

  const normalised = message.message.toLowerCase().replace(/\s+/g, " ");
  const { data, error } = await createSupabaseAdminClient()
    .from("contact_messages")
    .insert({ ...message, fingerprint: sha256(`${message.email}\n${normalised}`) })
    .select("id")
    .single();
  if (!error) {
    // After the response, so the visitor is not kept waiting on GitHub.
    after(() => notifyContactMessage({ id: data.id, topic: message.topic }));
    return "received";
  }
  if (isDuplicate(error)) return "duplicate";
  throw dbError(error);
}
