import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/** Teaches tailwind-merge the custom scales in tokens.css, so `text-label` and `text-ink` coexist. */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["label", "body", "title", "copy", "lead", "headline", "section", "display", "hero"],
      radius: ["input", "menu", "card", "pill"],
      shadow: ["raised", "drawer", "device"],
    },
  },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
