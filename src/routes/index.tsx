import { createFileRoute, Link, Navigate, useNavigate } from "@tanstack/react-router";
import { Compass, EyeOff, HeartHandshake, UserRound } from "lucide-react";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { Orbits, StarMark, Wordmark } from "@/components/app/brand";
import { Disclaimer, LanguageSwitch, Splash } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { useApp } from "@/lib/app-context";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "FALORA — Kendi gökyüzünü keşfet" },
      {
        name: "description",
        content:
          "Günlük burç yorumları, kahve falı, tarot ve rüya yorumlarıyla kendine sakin bir an ayır. Türkçe ve İngilizce.",
      },
      { property: "og:title", content: "FALORA — Kendi gökyüzünü keşfet" },
      {
        property: "og:description",
        content:
          "Astroloji, kahve falı, tarot ve rüya yorumu: eğlence ve kendini keşfetme için zarif bir uygulama.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Welcome,
});

const ICONS = [UserRound, HeartHandshake, EyeOff] as const;

function Welcome() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { ready, session, backendMode, demoDismissed, enterDemo } = useApp();
  const handledRedirectRef = useRef(false);

  useEffect(() => {
    if (handledRedirectRef.current) return;
    handledRedirectRef.current = true;

    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const queryParams = new URLSearchParams(window.location.search);
    const hasError =
      hashParams.has("error") ||
      hashParams.has("error_code") ||
      hashParams.has("error_description") ||
      queryParams.has("error") ||
      queryParams.has("error_code") ||
      queryParams.has("error_description");

    if (hasError) {
      toast.error(t.auth.linkExpired);
      window.history.replaceState(null, "", window.location.pathname);
      void navigate({ to: "/auth", replace: true });
      return;
    }

    if (hashParams.get("type") === "signup" && hashParams.has("access_token")) {
      toast.success(t.auth.emailVerifiedTitle);
    }
  }, [navigate, t.auth.emailVerifiedTitle, t.auth.linkExpired]);

  // While no backend is connected there are no real accounts yet, so the app
  // opens straight into the guest demo unless the visitor has left it.
  const autoDemo = ready && !session && backendMode === "demo" && !demoDismissed;
  useEffect(() => {
    if (autoDemo) void enterDemo();
  }, [autoDemo, enterDemo]);

  if (ready && session) return <Navigate to="/home" />;
  if (autoDemo) return <Splash />;

  return (
    <main className="flex min-h-dvh flex-col px-6 pb-8 pt-safe">
      <header className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-gold">
          <StarMark className="size-8" />
          <Wordmark />
        </span>
        <LanguageSwitch />
      </header>

      <section className="flex flex-1 flex-col items-center justify-center py-8 text-center">
        <Orbits className="size-56 animate-rise" />
        <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.22em] text-gold">
          {t.welcome.eyebrow}
        </p>
        <h1 className="mt-3 text-5xl font-semibold leading-[1.05] text-gold-gradient">
          {t.welcome.headline}
        </h1>
        <p className="mt-4 max-w-xs text-base leading-relaxed text-muted-foreground">
          {t.welcome.sub}
        </p>
      </section>

      <ul className="mb-7 space-y-3">
        {t.welcome.points.map((p, i) => {
          const Icon = ICONS[i] ?? UserRound;
          return (
            <li key={p.title} className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full border border-border bg-secondary/60 text-gold">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <p className="text-sm leading-relaxed text-muted-foreground">
                <span className="font-semibold text-foreground">{p.title}. </span>
                {p.body}
              </p>
            </li>
          );
        })}
      </ul>

      <div className="space-y-3">
        <Button asChild variant="gold" size="xl" className="w-full">
          <Link to="/auth" search={{ mode: "signup" }}>
            {t.welcome.getStarted}
          </Link>
        </Button>
        <Button asChild variant="soft" size="xl" className="w-full">
          <Link to="/auth">{t.welcome.haveAccount}</Link>
        </Button>
        <Button
          variant="outline"
          size="xl"
          className="w-full border-gold/50 bg-transparent text-gold hover:bg-accent hover:text-gold"
          onClick={() => void enterDemo()}
        >
          <Compass aria-hidden="true" />
          {t.demo.explore}
        </Button>
        <p className="text-center text-xs text-muted-foreground">{t.demo.exploreNote}</p>
      </div>

      <Disclaimer className="mt-6" />
      <Link
        to="/privacy"
        className="mt-3 text-center text-xs text-gold underline-offset-4 hover:underline"
      >
        {t.welcome.privacyLink}
      </Link>
    </main>
  );
}
