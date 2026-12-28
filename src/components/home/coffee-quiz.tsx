"use client";

import { ProductView } from "@shopify/hydrogen/react";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { QuickAdd } from "@/components/product/quick-add";
import { Button } from "@/components/ui/button";
import {
  matchCoffees,
  QUIZ,
  type QuizAnswers,
  type QuizCoffee,
  type QuizMatch,
} from "@/lib/coffee-quiz";
import { formatPrice } from "@/lib/money";
import { variantUrl } from "@/lib/variant-url";

/** The pressed button is gone after a step: focus moves to the new heading. */
function focusOnMount(node: HTMLElement | null) {
  node?.focus({ preventScroll: true });
}

function isComplete(answers: Partial<QuizAnswers>): answers is QuizAnswers {
  return QUIZ.every(({ key }) => answers[key] !== undefined);
}

export function CoffeeQuiz({ coffees }: { coffees: QuizCoffee[] }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Partial<QuizAnswers>>({});
  // Before the first answer the quiz must not take focus on page load.
  const [started, setStarted] = useState(false);

  function goTo(next: number) {
    setStarted(true);
    setStep(next);
  }

  const headingRef = started ? focusOnMount : undefined;

  if (step >= QUIZ.length && isComplete(answers)) {
    return (
      <Results
        key="results"
        coffees={coffees}
        answers={answers}
        headingRef={headingRef}
        onBack={() => goTo(step - 1)}
        onRestart={() => {
          setAnswers({});
          goTo(0);
        }}
      />
    );
  }

  const { key, question, options } = QUIZ[step];

  return (
    <div key={key} className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div aria-hidden="true" className="flex gap-1.5">
          {QUIZ.map((item, index) => (
            <span
              key={item.key}
              className={
                index <= step
                  ? "bg-primary h-1.5 flex-1 rounded-full"
                  : "bg-foreground/15 h-1.5 flex-1 rounded-full"
              }
            />
          ))}
        </div>
        <p className="text-muted-foreground text-sm">
          Question {step + 1} of {QUIZ.length}
        </p>
        <h3
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-bold outline-none"
        >
          {question}
        </h3>
      </div>
      <ul className="flex flex-col gap-3">
        {options.map((option) => (
          <li key={option.value}>
            <button
              type="button"
              // Marks the earlier choice after "Back".
              aria-pressed={answers[key] === option.value}
              onClick={() => {
                setAnswers({ ...answers, [key]: option.value });
                goTo(step + 1);
              }}
              className="group bg-card hover:border-foreground focus-visible:ring-ring aria-pressed:border-foreground flex w-full items-center justify-between gap-4 rounded-2xl border border-transparent px-5 py-4 text-left transition-colors outline-none focus-visible:ring-2"
            >
              <span>
                <span className="block font-bold">{option.label}</span>
                <span className="text-muted-foreground mt-0.5 block text-sm">
                  {option.hint}
                </span>
              </span>
              <ArrowRight
                aria-hidden="true"
                className="size-5 shrink-0 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
              />
            </button>
          </li>
        ))}
      </ul>
      {step > 0 ? <BackButton onClick={() => goTo(step - 1)} /> : null}
    </div>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <Button variant="ghost" size="pill" className="w-fit" onClick={onClick}>
      <ArrowLeft aria-hidden="true" />
      Back
    </Button>
  );
}

function productHref({ coffee, variant }: QuizMatch) {
  return variantUrl(
    {
      handle: coffee.handle,
      options: variant.options.map(({ name }) => ({
        name,
        optionValues: [],
      })),
    },
    variant.options,
  );
}

function Results({
  coffees,
  answers,
  headingRef,
  onBack,
  onRestart,
}: {
  coffees: QuizCoffee[];
  answers: QuizAnswers;
  headingRef: typeof focusOnMount | undefined;
  onBack: () => void;
  onRestart: () => void;
}) {
  const { matches, decaf } = matchCoffees(coffees, answers);

  return (
    <div className="flex flex-col gap-6">
      <h3
        ref={headingRef}
        tabIndex={-1}
        className="text-2xl font-bold outline-none"
      >
        {matches.length > 0
          ? "Your coffees"
          : "Everything that fits is sold out right now"}
      </h3>
      {matches.length > 0 ? (
        <ol className="flex flex-col gap-3">
          {matches.map((match) => (
            <li key={match.coffee.id}>
              <Match match={match} />
            </li>
          ))}
        </ol>
      ) : null}
      {decaf ? (
        <p className="text-sm">
          Late in the day?{" "}
          <Link
            href={productHref(decaf)}
            className="font-semibold underline underline-offset-4"
          >
            {decaf.coffee.title}
          </Link>{" "}
          has the taste without the caffeine.
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <BackButton onClick={onBack} />
        <Button variant="ghost" size="pill" onClick={onRestart}>
          <RotateCcw aria-hidden="true" />
          Start over
        </Button>
      </div>
    </div>
  );
}

function Match({ match }: { match: QuizMatch }) {
  const { coffee, variant } = match;
  const about = [
    coffee.roast ? `${coffee.roast} roast` : null,
    coffee.notes.join(", ").toLowerCase() || null,
  ].filter(Boolean);

  return (
    <ProductView
      context="recommendation"
      product={{ id: coffee.id, title: coffee.title, handle: coffee.handle }}
      className="bg-card flex flex-wrap items-center gap-4 rounded-2xl p-4"
    >
      <div className="bg-secondary relative size-20 shrink-0 overflow-hidden rounded-xl">
        {coffee.imageUrl ? (
          <Image
            src={coffee.imageUrl}
            alt=""
            fill
            sizes="80px"
            className="object-cover"
          />
        ) : null}
      </div>
      <div className="min-w-0 flex-1 basis-40">
        <h4 className="font-bold">
          <Link
            href={productHref(match)}
            className="underline-offset-4 hover:underline"
          >
            {coffee.title}
          </Link>
        </h4>
        <p className="text-muted-foreground mt-0.5 text-sm">
          {about.join(" · ")}
        </p>
        <p className="mt-1 text-sm">
          <span className="font-semibold">{formatPrice(variant.price)}</span>
          {` · ${variant.options.map(({ value }) => value).join(", ")}`}
        </p>
      </div>
      <div className="w-full sm:w-36">
        <QuickAdd
          handle={coffee.handle}
          title={coffee.title}
          variantId={variant.id}
        />
      </div>
    </ProductView>
  );
}
