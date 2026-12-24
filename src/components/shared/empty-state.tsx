import type { ReactNode } from "react";

interface EmptyStateProps {
  title: string;
  description: string;
  children?: ReactNode;
}

export function EmptyState({ title, description, children }: EmptyStateProps) {
  return (
    <div className="bg-secondary rounded-card flex flex-col items-center gap-3 px-6 py-14 text-center">
      <h2 className="text-xl font-bold">{title}</h2>
      <p className="text-muted-foreground max-w-md text-sm leading-6">
        {description}
      </p>
      {children ? <div className="mt-3">{children}</div> : null}
    </div>
  );
}
