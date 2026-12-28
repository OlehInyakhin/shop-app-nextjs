import { CoffeeQuiz } from "@/components/home/coffee-quiz";
import type { LandingSection } from "@/lib/catalog/content";

type QuizProps = Extract<LandingSection, { type: "quiz" }>;

export function QuizSection({ id, heading, subheading, coffees }: QuizProps) {
  if (coffees.length === 0) return null;
  const headingId = `section-${id}`;

  return (
    <section className="container-page" aria-labelledby={headingId}>
      <div className="bg-secondary rounded-sheet grid gap-10 px-6 py-10 sm:px-12 lg:min-h-[34rem] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16 lg:py-16">
        <div className="flex flex-col gap-4">
          <h2
            id={headingId}
            className="text-3xl leading-tight font-extrabold sm:text-4xl"
          >
            {heading}
          </h2>
          {subheading ? (
            <p className="text-muted-foreground max-w-md text-base leading-7">
              {subheading}
            </p>
          ) : null}
        </div>
        <CoffeeQuiz coffees={coffees} />
      </div>
    </section>
  );
}
