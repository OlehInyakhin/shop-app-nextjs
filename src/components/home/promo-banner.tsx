"use client";

import { Check, Copy } from "lucide-react";
import { useState, useSyncExternalStore, type ReactNode } from "react";

import {
  promoDeadline,
  splitDuration,
  type PromoSchedule,
} from "@/lib/countdown";

function subscribeToClock(onTick: () => void) {
  const timer = setInterval(onTick, 1000);
  return () => clearInterval(timer);
}

/** Current time in whole seconds; `null` in the cached server HTML. */
function useNow() {
  return useSyncExternalStore<number | null>(
    subscribeToClock,
    () => Math.floor(Date.now() / 1000) * 1000,
    () => null,
  );
}

interface PromoBannerProps {
  headingId: string;
  heading: string;
  subheading: string | null;
  code: string | null;
  schedule: PromoSchedule;
  timeZone: string;
  note: string | null;
  children: ReactNode;
}

/** The page is cached, so the browser counts and hides the promo on time. */
export function PromoBanner({
  headingId,
  heading,
  subheading,
  code,
  schedule,
  timeZone,
  note,
  children,
}: PromoBannerProps) {
  const now = useNow();
  const deadline = now === null ? null : promoDeadline(schedule, now, timeZone);
  if (now !== null && deadline === null) return null;

  return (
    <section className="container-page" aria-labelledby={headingId}>
      <div className="bg-espresso text-paper rounded-sheet grid gap-8 px-6 py-10 sm:px-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-16 lg:py-14">
        <div className="flex flex-col gap-5">
          <h2
            id={headingId}
            className="text-3xl leading-tight font-extrabold sm:text-4xl"
          >
            {heading}
          </h2>
          {subheading ? (
            <p className="text-paper/75 max-w-lg text-base leading-7">
              {subheading}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-3">
            {children}
            {code ? <CopyCode code={code} /> : null}
          </div>
        </div>
        <Countdown
          left={
            now === null || deadline === null
              ? null
              : splitDuration(deadline - now)
          }
          note={note}
        />
      </div>
    </section>
  );
}

function Countdown({
  left,
  note,
}: {
  left: ReturnType<typeof splitDuration> | null;
  note: string | null;
}) {
  const units = [
    ["Days", left?.days],
    ["Hours", left?.hours],
    ["Min", left?.minutes],
    ["Sec", left?.seconds],
  ] as const;

  return (
    <div className="flex flex-col gap-3">
      {/* Screen readers get the note below instead of a ticking clock. */}
      <div aria-hidden="true" className="flex gap-2 sm:gap-3">
        {units.map(([label, value]) => (
          <div
            key={label}
            data-unit={label}
            className="bg-paper/10 flex min-w-0 flex-1 flex-col items-center gap-1 rounded-2xl py-3 sm:w-20 sm:flex-none sm:py-4"
          >
            <span className="text-2xl font-extrabold tabular-nums sm:text-3xl">
              {value === undefined ? "--" : String(value).padStart(2, "0")}
            </span>
            <span className="text-paper/75 text-xs">{label}</span>
          </div>
        ))}
      </div>
      {note ? <p className="text-paper/75 text-sm">{note}</p> : null}
    </div>
  );
}

function CopyCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const Icon = copied ? Check : Copy;

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      // Clipboard is blocked: the code is on the button to type by hand.
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="border-paper/40 hover:bg-paper/10 focus-visible:ring-paper flex h-11 items-center gap-2 rounded-full border border-dashed px-5 text-sm font-semibold outline-none focus-visible:ring-2"
    >
      <span className="sr-only">Copy code </span>
      {code}
      <Icon aria-hidden="true" className="size-4" />
      <span role="status" className={copied ? undefined : "sr-only"}>
        {copied ? "Copied" : ""}
      </span>
    </button>
  );
}
