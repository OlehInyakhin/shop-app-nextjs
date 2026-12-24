import type { ReactNode } from "react";

interface StatusMessageProps {
  code: string;
  title: string;
  description: string;
  children?: ReactNode;
}

/** Centered message for 404, error and empty-route states. */
export function StatusMessage({
  code,
  title,
  description,
  children,
}: StatusMessageProps) {
  return (
    <div className="container-page flex flex-1 items-center justify-center py-16 lg:py-24">
      <div className="bg-secondary rounded-sheet flex w-full max-w-2xl flex-col items-center gap-5 px-6 py-14 text-center sm:px-12">
        <p className="text-muted-foreground text-sm font-bold tracking-[0.14em] uppercase">
          {code}
        </p>
        <h1 className="text-4xl font-extrabold sm:text-5xl">{title}</h1>
        <p className="text-muted-foreground max-w-md text-base leading-7">
          {description}
        </p>
        {children ? (
          <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
            {children}
          </div>
        ) : null}
      </div>
    </div>
  );
}
