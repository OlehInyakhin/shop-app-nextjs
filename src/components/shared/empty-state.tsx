interface EmptyStateProps {
  title: string;
  description: string;
}

export function EmptyState({ title, description }: EmptyStateProps) {
  return (
    <div className="border-border bg-muted/20 rounded-3xl border border-dashed p-10 text-center">
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      <p className="text-muted-foreground mx-auto mt-3 max-w-xl text-sm leading-6">
        {description}
      </p>
    </div>
  );
}
