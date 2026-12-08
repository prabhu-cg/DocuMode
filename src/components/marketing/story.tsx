"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import styles from "./story.module.css";
import { TruthLedger } from "./truth-ledger";

/** Matches the media query in story.module.css. */
const PINNED =
  "(min-width: 64rem) and (min-height: 44rem) and (prefers-reduced-motion: no-preference)";

const STEPS = [
  { label: "Read", caption: "DocuMode reads the file and changes nothing in it." },
  { label: "Record", caption: "It records what it found. What is missing stays missing." },
  { label: "Write", caption: "You add what only your team knows." },
  { label: "Import again", caption: "The file changed. You review it, and your words stay put." },
] as const;

export function Story() {
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLElement>(null);
  // null means "not driven": the stylesheet then shows a finished state.
  const [step, setStep] = useState<number | null>(null);

  /** Page positions between which the stage is stuck. */
  const range = () => {
    const el = track.current;
    const figure = stage.current;
    if (!el || !figure) return null;
    const stickyTop = parseFloat(getComputedStyle(figure).top) || 0;
    const start = el.getBoundingClientRect().top + window.scrollY - stickyTop;
    return { start, span: Math.max(el.offsetHeight - figure.offsetHeight, 1) };
  };

  useEffect(() => {
    const media = window.matchMedia(PINNED);
    let frame = 0;
    const read = () => {
      frame = 0;
      const bounds = media.matches && range();
      if (!bounds) return;
      const progress = (window.scrollY - bounds.start) / bounds.span;
      setStep(Math.floor(Math.min(Math.max(progress, 0), 0.999) * STEPS.length));
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(read);
    };
    const reset = () => {
      if (media.matches) schedule();
      else setStep(null);
    };
    reset();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    media.addEventListener("change", reset);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      media.removeEventListener("change", reset);
    };
  }, []);

  /** When pinned, the buttons move the page so scroll and selection never disagree. */
  const choose = (index: number) => {
    const bounds = window.matchMedia(PINNED).matches && range();
    if (!bounds) return setStep(index);
    const top = bounds.start + (bounds.span * (index + 0.5)) / STEPS.length;
    window.scrollTo({ top, behavior: "smooth" });
  };

  const shown = step ?? 2;

  return (
    <div ref={track} className={styles.track}>
      <figure
        ref={stage}
        className={cn(
          styles.pin,
          styles.stage,
          "mx-auto w-full max-w-marketing px-gutter pt-2 pb-10 lg:px-gutter-lg",
        )}
        data-step={step ?? undefined}
      >
        <div className={cn(styles.lift, "mx-auto w-full lg:max-w-[60rem]")}>
          {/* Laptop chrome from large screens; a plain panel below that. */}
          <div className="rounded-card border bg-card lg:rounded-b-none lg:border-0 lg:bg-device-bezel lg:p-3 lg:shadow-device">
            <div className="overflow-hidden rounded-card bg-card text-body lg:rounded-input">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2">
                <p className="text-title text-foreground">Button component</p>
                <div
                  role="group"
                  aria-label="Story step"
                  className={cn(styles.scripted, "flex flex-wrap gap-1")}
                >
                  {STEPS.map((item, index) => (
                    <Button
                      key={item.label}
                      variant="ghost"
                      size="xs"
                      aria-pressed={shown === index}
                      onClick={() => choose(index)}
                      className="aria-pressed:bg-accent aria-pressed:text-accent-foreground"
                    >
                      {item.label}
                    </Button>
                  ))}
                </div>
              </div>
              <TruthLedger />
            </div>
          </div>
          {/* The base, joined to the lid, with its thumb recess cut into the top edge. */}
          <div aria-hidden="true" className="hidden lg:block">
            <div className="-mx-10 flex h-3.5 justify-center rounded-b-card bg-device-deck shadow-device">
              <span className="h-1.5 w-28 rounded-b-input bg-device-bezel opacity-25" />
            </div>
          </div>
        </div>
        <figcaption className="mt-4 text-center">
          <span
            aria-live="polite"
            className={cn(styles.scripted, "block text-lead text-foreground")}
          >
            {STEPS[shown]!.caption}
          </span>
          {/* Without script the screen shows the state after a second import. */}
          <noscript>
            <span className="block text-lead text-foreground">{STEPS[3].caption}</span>
          </noscript>
          <span className="block text-body text-muted-foreground">
            Product preview with made-up data. Importing is planned, not yet built.
          </span>
        </figcaption>
      </figure>
    </div>
  );
}
