"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const day = (date: Date, timeZone?: string) =>
  date.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone });

function inLocalTime(date: Date): string {
  const time = date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return `today at ${time}`;
  if (date.toDateString() === yesterday.toDateString()) return `yesterday at ${time}`;
  return `${day(date)} at ${time}`;
}

/** The server cannot know the reader's time zone, so it sends a date and the browser refines it. */
export function EditedAt({ iso }: { iso: string }) {
  const date = new Date(iso);
  const text = useSyncExternalStore(
    subscribe,
    () => inLocalTime(date),
    () => day(date, "UTC"),
  );
  return <time dateTime={iso}>Edited {text}</time>;
}
