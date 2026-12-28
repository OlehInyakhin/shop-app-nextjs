"use client";

import { Pause, Play } from "lucide-react";
import { useState, type CSSProperties } from "react";

import type { LandingSection } from "@/lib/catalog/content";
import { cn } from "@/lib/utils";

type MarqueeProps = Extract<LandingSection, { type: "marquee" }>;

/** Items per half of the track: enough to fill a very wide screen. */
const MIN_ITEMS = 15;
const SECONDS_PER_ITEM = 5;

/**
 * Moving line of short messages, CSS only. The track is two equal halves and
 * moves by one of them, so the loop has no seam. Stops on hover, focus and
 * with the button; stands still with reduced motion.
 */
export function MarqueeSection({ heading, messages }: MarqueeProps) {
  const [paused, setPaused] = useState(false);
  if (messages.length === 0) return null;

  const copies = 2 * Math.ceil(MIN_ITEMS / messages.length);
  const duration = (copies / 2) * messages.length * SECONDS_PER_ITEM;
  const Icon = paused ? Play : Pause;

  return (
    <section
      aria-label={heading}
      className="group bg-secondary relative overflow-hidden"
    >
      <div
        style={{ "--marquee-duration": `${duration}s` } as CSSProperties}
        className={cn(
          "animate-marquee flex w-max group-focus-within:[animation-play-state:paused] group-hover:[animation-play-state:paused] motion-reduce:w-full motion-reduce:animate-none motion-reduce:justify-center",
          paused && "[animation-play-state:paused]",
        )}
      >
        {Array.from({ length: copies }, (_, copy) => (
          <ul
            key={copy}
            aria-hidden={copy > 0 || undefined}
            className={cn(
              "flex shrink-0 motion-reduce:shrink motion-reduce:flex-wrap motion-reduce:justify-center",
              copy > 0 && "motion-reduce:hidden",
            )}
          >
            {messages.map((message) => (
              <li
                key={message}
                className="flex items-center py-4 text-sm font-semibold whitespace-nowrap motion-reduce:py-2"
              >
                <span className="px-6">{message}</span>
                <span
                  aria-hidden="true"
                  className="bg-foreground/40 size-1.5 rounded-full motion-reduce:hidden"
                />
              </li>
            ))}
          </ul>
        ))}
      </div>
      <div className="from-secondary via-secondary absolute inset-y-0 right-0 flex items-center bg-linear-to-l via-60% to-transparent pr-2 pl-10 motion-reduce:hidden">
        <button
          type="button"
          onClick={() => setPaused(!paused)}
          aria-label={paused ? "Play moving text" : "Pause moving text"}
          className="hover:bg-foreground/10 focus-visible:ring-ring flex size-10 items-center justify-center rounded-full outline-none focus-visible:ring-2"
        >
          <Icon aria-hidden="true" className="size-4" />
        </button>
      </div>
    </section>
  );
}
