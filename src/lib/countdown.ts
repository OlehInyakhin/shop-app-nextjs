/**
 * When a promo runs. `dates`: one countdown to `endsAt`. `daily`: a countdown
 * to `dailyTime` that starts over every day; `startsAt` / `endsAt` then limit
 * the whole campaign and are optional.
 */
export interface PromoSchedule {
  mode: "dates" | "daily";
  /** ISO dates. */
  startsAt: string | null;
  endsAt: string | null;
  /** Store time, `HH:MM`. */
  dailyTime: string;
}

const DAY = 86_400;
const HALF_DAY = DAY / 2;

/** Seconds since midnight on the wall clock of `timeZone`. */
function wallSeconds(time: number, timeZone: string) {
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

function nextDaily(now: number, dailyTime: string, timeZone: string) {
  const [hours, minutes] = dailyTime.split(":").map(Number);
  const target = hours * 3600 + minutes * 60;
  const second = Math.floor(now / 1000) * 1000;
  const wait = (target - wallSeconds(second, timeZone) + DAY) % DAY || DAY;
  const next = second + wait * 1000;
  // Clocks may change on the way: move by the hour gained or lost.
  let drift = target - wallSeconds(next, timeZone);
  if (drift > HALF_DAY) drift -= DAY;
  if (drift < -HALF_DAY) drift += DAY;
  return next + drift * 1000;
}

/** The moment the timer counts to, or `null` while the promo is not running. */
export function promoDeadline(
  { mode, startsAt, endsAt, dailyTime }: PromoSchedule,
  now: number,
  timeZone: string,
): number | null {
  const end = endsAt ? Date.parse(endsAt) : null;
  if (startsAt && now < Date.parse(startsAt)) return null;
  if (end !== null && now >= end) return null;
  if (mode === "dates") return end;

  const daily = nextDaily(now, dailyTime, timeZone);
  return end === null ? daily : Math.min(daily, end);
}

export function splitDuration(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return {
    days: Math.floor(seconds / DAY),
    hours: Math.floor((seconds % DAY) / 3600),
    minutes: Math.floor((seconds % 3600) / 60),
    seconds: seconds % 60,
  };
}
