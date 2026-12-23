interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
}: SectionHeadingProps) {
  return (
    <div className="max-w-2xl space-y-3">
      {eyebrow ? (
        <p className="text-muted-foreground text-sm font-medium">{eyebrow}</p>
      ) : null}
      <h2 className="text-3xl font-semibold tracking-tight text-balance">
        {title}
      </h2>
      {description ? (
        <p className="text-muted-foreground text-sm leading-6 sm:text-base">
          {description}
        </p>
      ) : null}
    </div>
  );
}
