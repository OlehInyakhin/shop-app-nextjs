import { defaultLocale } from "@/lib/money";

export const CLOCK_TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Seconds since midnight on the wall clock of `timeZone`. */
export function wallSeconds(time: number, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(time);
  const part = (type: string) =>
    Number(parts.find((p) => p.type === type)?.value ?? 0);
  return part("hour") * 3600 + part("minute") * 60 + part("second");
}

/**
 * `14:00` as `2:00 PM`. Call it on the server and pass the text down: Node and
 * browsers can put different spaces before "PM".
 */
export function formatClockTime(time: string) {
  return new Date(`2000-01-01T${time}:00Z`).toLocaleTimeString(defaultLocale, {
    timeZone: "UTC",
    hour: "numeric",
    minute: "2-digit",
  });
}
