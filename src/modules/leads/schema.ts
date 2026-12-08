import { z } from "zod";
import { CONTACT_TOPICS, WAITLIST_SOURCES } from "@/content/forms";

const Email = z.string().trim().toLowerCase().pipe(z.email().max(320));

export const WaitlistInput = z.object({
  email: Email,
  source: z.enum(WAITLIST_SOURCES),
});

export const ContactInput = z.object({
  name: z.string().trim().min(1).max(120),
  email: Email,
  topic: z.enum(Object.keys(CONTACT_TOPICS) as [keyof typeof CONTACT_TOPICS]),
  message: z
    .string()
    .trim()
    .min(10)
    .max(4000)
    // Real enquiries rarely carry many links; link spam does.
    .refine((text) => (text.match(/https?:\/\//gi) ?? []).length <= 3),
});
