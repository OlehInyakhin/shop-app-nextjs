import type { MoneyV2 } from "@shopify/hydrogen";

export const QUIZ = [
  {
    key: "taste",
    question: "What do you like in a cup?",
    options: [
      {
        value: "bright",
        label: "Bright and fruity",
        hint: "Berries, citrus, flowers",
      },
      {
        value: "balanced",
        label: "Sweet and balanced",
        hint: "Caramel, apple, a little cocoa",
      },
      {
        value: "rich",
        label: "Rich and chocolatey",
        hint: "Nuts, toffee, a heavy body",
      },
    ],
  },
  {
    key: "brew",
    question: "How do you brew it?",
    options: [
      {
        value: "filter",
        label: "Pour-over, drip or AeroPress",
        hint: "Clean and light",
      },
      {
        value: "espresso",
        label: "Espresso machine or moka pot",
        hint: "Short and strong, or with milk",
      },
    ],
  },
  {
    key: "grinder",
    question: "Do you have a grinder?",
    options: [
      { value: "yes", label: "Yes", hint: "We send whole beans" },
      { value: "no", label: "No", hint: "We grind it for your brewer" },
    ],
  },
] as const;

type Question = (typeof QUIZ)[number];
export type QuizAnswers = {
  [Q in Question as Q["key"]]: Q["options"][number]["value"];
};

/** What the quiz needs to know about a coffee. */
export interface QuizCoffee {
  id: string;
  handle: string;
  title: string;
  imageUrl: string | null;
  /** `custom.roast_level`, such as "Medium-dark". */
  roast: string | null;
  notes: string[];
  /** Tags; `espresso`, `filter` and `decaf` matter here. */
  tags: string[];
  /** Available variants, smallest bag first. */
  variants: {
    id: string;
    options: { name: string; value: string }[];
    price: MoneyV2;
  }[];
}

export interface QuizMatch {
  coffee: QuizCoffee;
  /** The smallest bag with the right grind. */
  variant: QuizCoffee["variants"][number];
}

const ROASTS = ["light", "medium", "medium-dark", "dark"];
const TASTE_ROAST = { bright: 0, balanced: 1, rich: 2 };
const BREW_GRIND = { filter: "Filter", espresso: "Espresso" };
const WHOLE_BEAN = "Whole bean";
const MAX_MATCHES = 3;

// A wrong brewing method costs more than a roast one step off, and less than
// two steps: a light roast for espresso comes after a medium espresso roast.
const ROAST_STEP_PENALTY = 2;
const BREW_PENALTY = 3;

function toMatch(coffee: QuizCoffee, answers: QuizAnswers): QuizMatch[] {
  const grind =
    answers.grinder === "yes" ? WHOLE_BEAN : BREW_GRIND[answers.brew];
  const variant = coffee.variants.find(({ options }) =>
    options.some(({ value }) => value === grind),
  );
  return variant ? [{ coffee, variant }] : [];
}

function penalty(coffee: QuizCoffee, { taste, brew }: QuizAnswers) {
  const roast = ROASTS.indexOf(coffee.roast?.toLowerCase() ?? "");
  // Unknown roast: after every coffee we can describe.
  if (roast === -1) return Infinity;
  return (
    Math.abs(roast - TASTE_ROAST[taste]) * ROAST_STEP_PENALTY +
    (coffee.tags.includes(brew) ? 0 : BREW_PENALTY)
  );
}

const isDecaf = (coffee: QuizCoffee) => coffee.tags.includes("decaf");

/** Best coffees first; ties keep the collection order. */
export function matchCoffees(coffees: QuizCoffee[], answers: QuizAnswers) {
  const ranked = coffees
    .filter((coffee) => !isDecaf(coffee))
    .map((coffee) => ({ coffee, score: penalty(coffee, answers) }))
    .filter(({ score }) => score < Infinity)
    .sort((a, b) => a.score - b.score);
  return {
    matches: ranked
      .flatMap(({ coffee }) => toMatch(coffee, answers))
      .slice(0, MAX_MATCHES),
    decaf:
      coffees
        .filter(isDecaf)
        .flatMap((coffee) => toMatch(coffee, answers))[0] ?? null,
  };
}
