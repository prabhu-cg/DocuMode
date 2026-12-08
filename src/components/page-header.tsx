export function PageHeader({ title, description }: { title: string; description?: string | null }) {
  return (
    <header className="mb-8">
      <h1 className="text-headline break-words">{title}</h1>
      {description && <p className="mt-1 max-w-prose text-muted-foreground">{description}</p>}
    </header>
  );
}
