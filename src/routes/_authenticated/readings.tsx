import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Crown } from "lucide-react";
import { useMemo } from "react";
import { Disclaimer, ExampleBadge, Panel, PremiumGate, Screen } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { useApp } from "@/lib/app-context";
import { calculateNatalChart } from "@/lib/astro/ephemeris";
import { SAMPLE_DAILY, SAMPLE_MONTHLY, SAMPLE_WEEKLY } from "@/lib/content/horoscopes";
import { checkAccess } from "@/lib/entitlements";
import { pageHead } from "@/lib/head";
import { useI18n } from "@/lib/i18n";
import { getServices } from "@/lib/services";
import { cn } from "@/lib/utils";

type Period = "daily" | "weekly" | "monthly";

export const Route = createFileRoute("/_authenticated/readings")({
  validateSearch: (search: Record<string, unknown>): { period?: Period } => {
    const p = search["period"];
    return p === "daily" || p === "weekly" || p === "monthly" ? { period: p } : {};
  },
  head: () =>
    pageHead("Dönemsel yorumlar", "Burcuna göre günlük, haftalık ve aylık değerlendirmeler."),
  component: ReadingsPage,
});

function ReadingsPage() {
  const { t, pick, locale, formatDate } = useI18n();
  const { period } = Route.useSearch();
  const active: Period = period ?? "weekly";
  const { profile, premium } = useApp();
  const natal = useMemo(() => calculateNatalChart(profile), [profile]);
  const sun = natal?.sun ?? null;
  const editorialQuery = useQuery({
    queryKey: ["editorial", active, locale],
    queryFn: () => getServices().editorial.list(active, locale),
    staleTime: 60_000,
  });
  const published = useMemo(() => {
    if (!sun) return null;
    const signName = pick(sun.sign.name).toLocaleLowerCase(locale);
    const items = (editorialQuery.data ?? []).filter((item) => item.state === "published");
    return (
      items.find((item) => item.title.toLocaleLowerCase(locale).includes(signName)) ??
      items[0] ??
      null
    );
  }, [editorialQuery.data, sun, pick, locale]);
  const access = checkAccess(
    active === "monthly"
      ? "reading_monthly"
      : active === "daily"
        ? "daily_horoscope"
        : "reading_weekly",
    premium,
  );
  const now = new Date();
  const tab =
    "flex-1 rounded-full px-3 py-2 text-center text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap";

  return (
    <Screen title={t.readings.title}>
      <div className="flex rounded-full border border-border bg-secondary/50 p-1" role="tablist">
        <Link
          to="/readings"
          search={{ period: "daily" }}
          role="tab"
          aria-selected={active === "daily"}
          replace
          className={cn(
            tab,
            active === "daily"
              ? "bg-gold-gradient text-primary-foreground"
              : "text-muted-foreground",
          )}
        >
          {t.readings.daily}
        </Link>
        <Link
          to="/readings"
          search={{ period: "weekly" }}
          role="tab"
          aria-selected={active === "weekly"}
          replace
          className={cn(
            tab,
            active === "weekly"
              ? "bg-gold-gradient text-primary-foreground"
              : "text-muted-foreground",
          )}
        >
          {t.readings.weekly}
        </Link>
        <Link
          to="/readings"
          search={{ period: "monthly" }}
          role="tab"
          aria-selected={active === "monthly"}
          replace
          className={cn(
            tab,
            "inline-flex items-center justify-center gap-1.5",
            active === "monthly"
              ? "bg-gold-gradient text-primary-foreground"
              : "text-muted-foreground",
          )}
        >
          {!premium ? <Crown className="size-3.5" aria-hidden="true" /> : null}
          {t.readings.monthly}
        </Link>
      </div>

      {!sun ? (
        <Panel className="space-y-3 text-center">
          <p className="text-sm text-muted-foreground">{t.readings.needProfile}</p>
          <Button asChild variant="soft">
            <Link to="/birth-profile">{t.home.completeProfileCta}</Link>
          </Button>
        </Panel>
      ) : !access.allowed ? (
        <PremiumGate reason={access.reason} />
      ) : (
        <Panel>
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-medium text-gold">
              {active === "monthly"
                ? formatDate(now, { month: "long", year: "numeric" })
                : active === "daily"
                  ? formatDate(now, { weekday: "long", day: "numeric", month: "long" })
                  : t.readings.weekOf}
            </p>
            {!published ? <ExampleBadge /> : null}
          </div>
          <div className="mt-4 flex items-center gap-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-accent font-display text-2xl text-gold">
              {sun.sign.glyph}
            </span>
            <h2 className="text-2xl font-semibold">
              {published ? published.title : t.readings.forSign(pick(sun.sign.name))}
            </h2>
          </div>
          <p className="mt-4 text-[15px] leading-relaxed text-foreground/90">
            {published
              ? published.body
              : pick(
                  active === "daily"
                    ? SAMPLE_DAILY[sun.sign.id]
                    : active === "monthly"
                      ? SAMPLE_MONTHLY[sun.sign.element]
                      : SAMPLE_WEEKLY[sun.sign.element],
                )}
          </p>
          {!published ? (
            <p className="mt-3 text-xs text-muted-foreground">{t.common.exampleNote}</p>
          ) : null}
        </Panel>
      )}
      <Disclaimer />
    </Screen>
  );
}
