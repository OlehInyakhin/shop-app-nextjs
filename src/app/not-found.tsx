import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] w-full max-w-6xl flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <p className="text-muted-foreground text-sm">404</p>
      <h1 className="text-3xl font-semibold tracking-tight">
        Страница не найдена
      </h1>
      <p className="text-muted-foreground max-w-md">
        Похоже, такой страницы в storefront пока нет или она была перемещена.
      </p>
      <Link
        href="/"
        className="text-sm font-medium underline underline-offset-4"
      >
        Вернуться на главную
      </Link>
    </main>
  );
}
