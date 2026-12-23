import { Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";
import { StarMark } from "@/components/app/brand";
import { LanguageSwitch } from "@/components/app/ui";
import { useI18n } from "@/lib/i18n";

/** Frame for signed-out screens: back link, language switch, title. */
export function AuthFrame({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const { t } = useI18n();
  return (
    <main className="flex min-h-dvh flex-col px-6 pb-8 pt-safe">
      <header className="flex items-center justify-between">
        <Link
          to="/"
          aria-label={t.common.back}
          className="grid size-9 place-items-center rounded-full border border-border bg-secondary/60 hover:bg-accent"
        >
          <ChevronLeft className="size-4" />
        </Link>
        <LanguageSwitch />
      </header>
      <div className="mt-10 animate-rise">
        <StarMark className="size-11 text-gold" />
        <h1 className="mt-5 text-4xl font-semibold leading-tight">{title}</h1>
        {subtitle ? (
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{subtitle}</p>
        ) : null}
      </div>
      <div className="mt-8 flex-1">{children}</div>
    </main>
  );
}
