"use client";

import Link from "next/link";
import { useActionState, useId } from "react";
import { useFormStatus } from "react-dom";
import { contactAction, joinWaitlistAction } from "@/app/(marketing)/actions";
import { FormStatus } from "@/components/action-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CONTACT_TOPICS, HONEYPOT_FIELD, type WaitlistSource } from "@/content/forms";

function Send({ children, variant }: { children: string; variant?: "default" | "outline" }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant={variant} disabled={pending}>
      {pending ? "Sending…" : children}
    </Button>
  );
}

/** Off screen and out of the tab order. People never fill it in; scripts often do. */
function Honeypot() {
  return (
    <div aria-hidden="true" className="absolute left-[-10000px] size-px overflow-hidden">
      <label>
        Leave this empty
        <input type="text" name={HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  );
}

const privacy = (
  <Link href="/privacy" className="text-primary-text underline underline-offset-4">
    privacy notice
  </Link>
);

export function WaitlistForm({
  source,
  secondary = false,
}: {
  source: WaitlistSource;
  /** Set where the page already has its one filled primary button. */
  secondary?: boolean;
}) {
  const [state, action] = useActionState(joinWaitlistAction.bind(null, source), {});
  const id = useId();
  return (
    <form action={action} className="flex w-full max-w-md flex-col gap-3">
      <Label htmlFor={id}>Email address</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id={id}
          name="email"
          type="email"
          autoComplete="email"
          required
          maxLength={320}
          defaultValue={state.values?.email}
        />
        <Send variant={secondary ? "outline" : "default"}>Join the waitlist</Send>
      </div>
      <Honeypot />
      <FormStatus state={state} />
      <p className="text-muted-foreground">
        We use your address only to tell you about DocuMode. See the {privacy}.
      </p>
    </form>
  );
}

export function ContactForm() {
  const [state, action] = useActionState(contactAction, {});
  const values = state.values;
  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="contact-name">Name</Label>
          <Input
            id="contact-name"
            name="name"
            autoComplete="name"
            required
            maxLength={120}
            defaultValue={values?.name}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="contact-email">Email address</Label>
          <Input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={320}
            defaultValue={values?.email}
          />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="contact-topic">Topic</Label>
        <Select
          id="contact-topic"
          name="topic"
          key={values?.topic}
          defaultValue={values?.topic ?? "general"}
        >
          {Object.entries(CONTACT_TOPICS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="contact-message">Message</Label>
        <Textarea
          id="contact-message"
          name="message"
          required
          minLength={10}
          maxLength={4000}
          rows={6}
          defaultValue={values?.message}
        />
      </div>
      <Honeypot />
      <div>
        <Send>Send message</Send>
      </div>
      <FormStatus state={state} />
      <p className="text-muted-foreground">
        We store your message so that we can reply. See the {privacy}.
      </p>
    </form>
  );
}
