import { wallSeconds } from "@/lib/wall-clock";

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export interface DaySpan {
  min: number;
  max: number;
}

/** The `delivery_settings` entry. All spans are in working days. */
export interface DeliverySettings {
  /** Store time, `HH:MM`: later orders count from the next working day. */
  orderBy: string;
  /** Working days, as in `WEEKDAYS`. Never empty. */
  days: string[];
  /** ISO dates without work and delivery. */
  holidays: string[];
  handling: DaySpan;
  methods: { name: string; transit: DaySpan }[];
}

export interface DeliveryEstimate {
  /** Midnight UTC of the calendar day the order goes into work. */
  start: number;
  startsToday: boolean;
  methods: { name: string; from: number; to: number }[];
}

const DAY = 86_400_000;

function toSeconds(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 3600 + minutes * 60;
}

/** Midnight UTC of the calendar day in `timeZone`. */
function calendarDay(now: number, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(now);
  const part = (type: string) =>
    Number(parts.find((p) => p.type === type)?.value);
  return Date.UTC(part("year"), part("month") - 1, part("day"));
}

export function estimateDelivery(
  { orderBy, days, holidays, handling, methods }: DeliverySettings,
  now: number,
  timeZone: string,
): DeliveryEstimate {
  const closed = new Set(holidays);
  const isWorking = (day: number) =>
    days.includes(WEEKDAYS[new Date(day).getUTCDay()]) &&
    !closed.has(new Date(day).toISOString().slice(0, 10));
  const addWorkingDays = (day: number, count: number) => {
    let result = day;
    for (let left = count; left > 0;) {
      result += DAY;
      if (isWorking(result)) left -= 1;
    }
    return result;
  };

  const today = calendarDay(now, timeZone);
  const startsToday =
    isWorking(today) && wallSeconds(now, timeZone) < toSeconds(orderBy);
  const start = startsToday ? today : addWorkingDays(today, 1);

  return {
    start,
    startsToday,
    methods: methods.map(({ name, transit }) => ({
      name,
      from: addWorkingDays(start, handling.min + transit.min),
      to: addWorkingDays(start, handling.max + transit.max),
    })),
  };
}
