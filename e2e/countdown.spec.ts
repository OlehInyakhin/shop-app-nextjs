import { expect, test } from "@playwright/test";

import {
  promoDeadline,
  splitDuration,
  type PromoSchedule,
} from "../src/lib/countdown";

const TZ = "America/New_York";
const at = (iso: string) => Date.parse(iso);
const deadline = (schedule: PromoSchedule, now: string) => {
  const time = promoDeadline(schedule, at(now), TZ);
  return time === null ? null : new Date(time).toISOString();
};

test("dates: counts to the end, only between start and end", () => {
  const promo: PromoSchedule = {
    mode: "dates",
    startsAt: "2027-01-01T05:00:00Z",
    endsAt: "2027-01-11T04:59:00Z",
    dailyTime: "00:00",
  };
  expect(deadline(promo, "2027-01-01T04:59:59Z")).toBeNull();
  expect(deadline(promo, "2027-01-01T05:00:00Z")).toBe(
    "2027-01-11T04:59:00.000Z",
  );
  expect(deadline(promo, "2027-01-11T04:59:00Z")).toBeNull();
  expect(deadline({ ...promo, endsAt: null }, "2027-01-05T00:00:00Z")).toBe(
    null,
  );
});

test("daily: starts over at the set store time, also when clocks change", () => {
  const promo: PromoSchedule = {
    mode: "daily",
    startsAt: null,
    endsAt: null,
    dailyTime: "14:00",
  };
  // 14:00 in New York is 19:00 UTC in winter.
  expect(deadline(promo, "2027-01-05T18:59:59Z")).toBe(
    "2027-01-05T19:00:00.000Z",
  );
  expect(deadline(promo, "2027-01-05T19:00:00Z")).toBe(
    "2027-01-06T19:00:00.000Z",
  );
  // Summer time starts on March 14 and ends on November 7, 2027.
  expect(deadline(promo, "2027-03-13T20:00:00Z")).toBe(
    "2027-03-14T18:00:00.000Z",
  );
  expect(deadline(promo, "2027-11-06T19:00:00Z")).toBe(
    "2027-11-07T19:00:00.000Z",
  );
  // The campaign end cuts the last day short.
  expect(
    deadline(
      { ...promo, endsAt: "2027-01-06T12:00:00Z" },
      "2027-01-05T20:00:00Z",
    ),
  ).toBe("2027-01-06T12:00:00.000Z");
});

test("splits the time left into units", () => {
  expect(splitDuration(((26 * 60 + 3) * 60 + 4) * 1000)).toEqual({
    days: 1,
    hours: 2,
    minutes: 3,
    seconds: 4,
  });
});
