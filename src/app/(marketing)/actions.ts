"use server";

import { runAction } from "@/lib/action";
import type { ActionState } from "@/lib/action-state";
import { AppError } from "@/lib/errors";
import { clientIp } from "@/lib/request";
import { HONEYPOT_FIELD } from "@/content/forms";
import { joinWaitlist, submitContact } from "@/modules/leads";

const text = (formData: FormData, name: string) => String(formData.get(name) ?? "");

const submitter = async (formData: FormData) => ({
  ip: await clientIp(),
  honeypot: formData.get(HONEYPOT_FIELD),
});

const FIELD_HELP: Record<string, string> = {
  email: "Enter a valid email address.",
  name: "Enter your name.",
  topic: "Choose a topic.",
  message: "Write between 10 and 4,000 characters, with no more than three links.",
};

/** Says which field to fix, in plain words. */
async function explain<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof AppError && error.message.startsWith("Invalid input: ")) {
      const fields = error.message.slice("Invalid input: ".length).split(", ");
      throw new AppError(
        "validation_failed",
        fields.map((field) => FIELD_HELP[field] ?? "Check the form.").join(" "),
      );
    }
    throw error;
  }
}

export async function joinWaitlistAction(
  source: string,
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const values = { email: text(formData, "email") };
  const result = await runAction(async () => {
    await explain(async () => joinWaitlist({ ...values, source }, await submitter(formData)));
    return { message: "You are on the waitlist. We will email you when early access opens." };
  });
  return result.error ? { ...result, values } : result;
}

export async function contactAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const values = {
    name: text(formData, "name"),
    email: text(formData, "email"),
    topic: text(formData, "topic"),
    message: text(formData, "message"),
  };
  const result = await runAction(async () => {
    const outcome = await explain(async () => submitContact(values, await submitter(formData)));
    return {
      message:
        outcome === "duplicate"
          ? "We already have this message, so there is no need to send it again."
          : "Message received. We will reply by email.",
    };
  });
  return result.error ? { ...result, values } : result;
}
