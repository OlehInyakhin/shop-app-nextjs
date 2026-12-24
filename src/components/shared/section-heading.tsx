import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  title: string;
  description?: string | null;
  /** Heading level: `h1` for a page title, `h2` for a section. */
  as?: "h1" | "h2";
  /** Trailing content, such as a "Shop all" link. */
  action?: ReactNode;
  id?: string;
  className?: string;
}

export function SectionHeading({
  title,
  description,
  as: Heading = "h2",
  action,
  id,
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-end justify-between gap-x-8 gap-y-4",
        className,
      )}
    >
      <div className="max-w-2xl space-y-3">
        <Heading
          id={id}
          className={cn(
            "font-extrabold",
            Heading === "h1" ? "text-4xl sm:text-5xl" : "text-3xl sm:text-4xl",
          )}
        >
          {title}
        </Heading>
        {description ? (
          <p className="text-muted-foreground text-base leading-7">
            {description}
          </p>
        ) : null}
      </div>
      {action}
    </div>
  );
}
