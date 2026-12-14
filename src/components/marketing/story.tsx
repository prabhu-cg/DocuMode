"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import screens from "@/content/marketing-screens.json";
import { cn } from "@/lib/utils";
import styles from "./story.module.css";

/** Matches the media query in story.module.css. */
const PINNED =
  "(min-width: 64rem) and (min-height: 44rem) and (prefers-reduced-motion: no-preference)";

/**
 * The four screens are real captures of the app (see docs/marketing-screenshots.md), in this order.
 * `focus` is where, in each capture, the caption's point can be seen: measured when it was taken.
 */
const STEPS = [
  { label: "Read", caption: "DocuMode reads the file and changes nothing in it." },
  { label: "Record", caption: "It records what it found. What is missing stays missing." },
  { label: "Write", caption: "You add what only your team knows." },
  { label: "Import again", caption: "The file changed. You review it, and your words stay put." },
] as const;

const SHOTS = screens.steps;
const pct = (n: number) => `${(n * 100).toFixed(2)}%`;

export function Story() {
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLElement>(null);
  // null means "not driven": the stylesheet then shows a finished state.
  const [step, setStep] = useState<number | null>(null);
  // The first highlight waits for the lid to open; after that it follows the curtain closely.
  const [settled, setSettled] = useState(false);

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
    const settle = window.setTimeout(() => setSettled(true), 2400);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(settle);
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
  const focus = SHOTS[shown]!.focus;
  const chip = (focus as { chip?: string }).chip;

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
        <div className={cn(styles.device, "mx-auto w-full")}>
          {/* The lid. From large screens it is a laptop; below that, a plain framed screenshot. */}
          <div className={styles.lid}>
            <div className="relative rounded-card border bg-card lg:rounded-t-card lg:rounded-b-none lg:border-0 lg:bg-device-bezel lg:px-2.5 lg:pt-4 lg:pb-3 lg:shadow-device">
              {/* The camera, in the thin top bezel. */}
              <span
                aria-hidden="true"
                className="absolute top-1.5 left-1/2 hidden size-1.5 -translate-x-1/2 rounded-full bg-muted-foreground opacity-40 lg:block"
              />
              <div
                className={cn(
                  styles.screen,
                  "relative aspect-[1100/688] overflow-hidden rounded-card bg-background lg:rounded-sm",
                )}
              >
                {SHOTS.map((shot, index) => (
                  <div key={shot.id} className={styles.shot} data-index={index}>
                    <Image
                      src={shot.file}
                      alt={shot.alt}
                      fill
                      sizes="(min-width: 64rem) 52rem, 100vw"
                      quality={82}
                      priority={index === 0}
                      loading="eager"
                      className="object-cover object-top"
                    />
                  </div>
                ))}
                {/* Remounts on every step, so it arrives fresh where the caption is pointing. */}
                <div
                  key={shown}
                  aria-hidden="true"
                  data-ring=""
                  className={cn(styles.focus, !settled && styles.intro)}
                  style={
                    {
                      "--fx": pct(focus.x),
                      "--fy": pct(focus.y),
                      "--fw": pct(focus.w),
                      "--fh": pct(focus.h),
                    } as CSSProperties
                  }
                >
                  {/* Placed where it hides the least: above by default, below, or inside the ring. */}
                  <span
                    className={cn(
                      "absolute hidden rounded-pill bg-primary px-2.5 py-0.5 text-label whitespace-nowrap text-primary-foreground sm:block",
                      chip === "inside" && "top-1/2 right-3 -translate-y-1/2",
                      chip === "inside-bottom" && "right-3 bottom-3",
                      chip === "below" && "top-full left-[-2px] mt-1",
                      chip === "above-right" && "right-[-2px] bottom-full mb-1",
                      (chip === "above" || chip === undefined) && "bottom-full left-[-2px] mb-1",
                    )}
                  >
                    {focus.label}
                  </span>
                </div>
              </div>
            </div>
          </div>
          {/* The base, joined to the lid, with its thumb recess cut into the top edge. */}
          <div aria-hidden="true" className="hidden lg:block">
            <div className="-mx-[5%] flex h-4 justify-center rounded-b-[1.25rem] border-t border-device-bezel/25 bg-device-deck shadow-device">
              <span className="h-1.5 w-28 rounded-b-input bg-device-bezel opacity-25" />
            </div>
          </div>
        </div>

        <div
          role="group"
          aria-label="Story step"
          className={cn(
            styles.scripted,
            styles.late,
            styles.steps,
            "relative mx-auto mt-7 grid max-w-md grid-cols-4 rounded-pill border bg-card p-1",
          )}
          style={{ "--i": shown } as CSSProperties}
        >
          <span aria-hidden="true" className={styles.indicator} />
          {STEPS.map((item, index) => (
            <button
              key={item.label}
              type="button"
              aria-pressed={shown === index}
              onClick={() => choose(index)}
              className="focus-ring relative z-10 rounded-pill px-1 py-1.5 text-label whitespace-nowrap text-muted-foreground transition-colors duration-150 hover:text-foreground aria-pressed:text-accent-foreground"
            >
              {item.label}
            </button>
          ))}
        </div>

        <figcaption className="mt-4 text-center">
          <span
            aria-live="polite"
            className={cn(styles.scripted, styles.late, "block text-lead text-foreground")}
          >
            {STEPS[shown]!.caption}
          </span>
          {/* Without script the screen shows the state after a second import. */}
          <noscript>
            <span className="block text-lead text-foreground">{STEPS[3].caption}</span>
          </noscript>
          <span className="block text-body text-muted-foreground">
            Screenshots of the working app, using a made-up sample design system.
          </span>
        </figcaption>
      </figure>
    </div>
  );
}
