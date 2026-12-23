import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Briefcase,
  CalendarDays,
  CalendarRange,
  ChevronRight,
  CloudMoon,
  Coffee,
  Crown,
  Heart,
  HeartHandshake,
  History,
  Layers,
  NotebookPen,
  Orbit,
  ShieldAlert,
  Sparkles,
  Sun,
  Wallet,
} from "lucide-react";
import { useMemo } from "react";
import { MoonDisc } from "@/components/app/moon";
import { ShareStoryButton } from "@/components/app/story-share-sheet";
import { Disclaimer, ExampleBadge, LanguageSwitch, Panel, SectionTitle } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { useApp } from "@/lib/app-context";
import { calculateNatalChart, calculateSkyPositions, formatDegree } from "@/lib/astro/ephemeris";
import { buildDailyEnergyFromSky } from "@/lib/astro/interpretations";
import { moonAt } from "@/lib/astro/moon";
import { ELEMENT_NAMES } from "@/lib/astro/zodiac";
import { SAMPLE_DAILY, SAMPLE_GENERAL } from "@/lib/content/horoscopes";
import { pageHead } from "@/lib/head";
import { useI18n } from "@/lib/i18n";
import { getServices } from "@/lib/services";

export const Route = createFileRoute("/_authenticated/home")({
  head: () =>
    pageHead(
      "Ana Sayfa",
      "Günlük astrolojik enerji özeti, gerçek gökyüzü hareketleri ve kişisel yorumların.",
    ),
  component: HomePage,
});

function HomePage() {
  const { t, pick, locale, formatDate } = useI18n();
  const { profile, prefs, premium } = useApp();
  const now = useMemo(() => new Date(), []);
  const sky = useMemo(() => calculateSkyPositions(now), [now]);
  const natal = useMemo(
    () => (prefs.personalization ? calculateNatalChart(profile) : null),
    [profile, prefs.personalization],
  );
  const energy = useMemo(() => buildDailyEnergyFromSky(sky), [sky]);
  const moonPhase = useMemo(() => moonAt(now), [now]);

  const editorialHoroscopes = useQuery({
    queryKey: ["editorial", "daily", locale],
    queryFn: () => getServices().editorial.list("daily", locale),
    staleTime: 60_000,
  });
  const editorialAnnouncements = useQuery({
    queryKey: ["editorial", "sky_event", locale],
    queryFn: () => getServices().editorial.list("sky_event", locale),
    staleTime: 60_000,
  });

  const publishedHoroscope = useMemo(() => {
    const items = (editorialHoroscopes.data ?? []).filter((item) => item.state === "published");
    if (natal) {
      const signName = pick(natal.sun.sign.name).toLocaleLowerCase(locale);
      const match = items.find((item) => item.title.toLocaleLowerCase(locale).includes(signName));
      if (match) return match;
    }
    return items[0] ?? null;
  }, [editorialHoroscopes.data, natal, pick, locale]);

  const publishedAnnouncement = useMemo(
    () => (editorialAnnouncements.data ?? []).find((item) => item.state === "published") ?? null,
    [editorialAnnouncements.data],
  );

  const skySun = sky.find((p) => p.id === "sun") ?? sky[0];
  const skyMoon = sky.find((p) => p.id === "moon") ?? sky[1] ?? sky[0];
  const retroPlanets = sky.filter((p) => p.retrograde);
  if (!skySun || !skyMoon) return null;

  const cards = [
    { to: "/chart", f: t.features.chart, Icon: Orbit },
    { to: "/journal", f: t.features.journal, Icon: NotebookPen },
    { to: "/tarot", f: t.features.tarot, Icon: Layers },
    { to: "/dream", f: t.features.dream, Icon: CloudMoon },
    { to: "/coffee", f: t.features.coffee, Icon: Coffee },
    { to: "/compatibility", f: t.features.compatibility, Icon: HeartHandshake },
    { to: "/readings", f: t.features.weekly, Icon: CalendarDays },
    { to: "/history", f: t.features.history, Icon: History },
  ] as const;

  const dailyAreas = [
    { key: "love", label: t.home.love, text: pick(energy.love), Icon: Heart },
    { key: "career", label: t.home.career, text: pick(energy.career), Icon: Briefcase },
    { key: "money", label: t.home.money, text: pick(energy.money), Icon: Wallet },
    { key: "health", label: t.home.health, text: pick(energy.health), Icon: Sun },
  ] as const;

  return (
    <div className="animate-rise space-y-6 px-5 pb-8 pt-safe">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">
            {formatDate(now, { weekday: "long", day: "numeric", month: "long" })}
          </p>
          <h1 className="truncate text-3xl font-semibold">
            {profile?.displayName ? t.home.greeting(profile.displayName) : t.home.greetingAnon}
          </h1>
        </div>
        <LanguageSwitch />
      </header>

      {/* Daily energy summary & personal Big Three */}
      <Panel className="relative overflow-hidden">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-5 -top-10 font-display text-[9.5rem] leading-none text-gold/10"
        >
          {natal?.sun.sign.glyph ?? skyMoon.sign.glyph}
        </span>
        <div className="relative space-y-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-gold">{t.home.overview}</p>
            <div className="flex items-center gap-1.5">
              {!publishedHoroscope ? <ExampleBadge /> : null}
              <ShareStoryButton
                compact
                className="min-h-9 min-w-9 size-9"
                data={{
                  kind: "daily",
                  dateLabel: formatDate(now, { weekday: "long", day: "numeric", month: "long" }),
                  signLine: natal
                    ? `${natal.sun.sign.glyph} ${pick(natal.sun.sign.name)} · ${natal.moon.sign.glyph} ${pick(natal.moon.sign.name)}`
                    : undefined,
                  moonFraction: moonPhase.fraction,
                  moonSign: pick(skyMoon.sign.name),
                  moonGlyph: skyMoon.sign.glyph,
                  sunSign: pick(skySun.sign.name),
                  sunGlyph: skySun.sign.glyph,
                  motivation: pick(energy.motivation),
                  luckyHours: energy.luckyHours,
                }}
              />
            </div>
          </div>

          {natal ? (
            <div className="grid grid-cols-3 gap-2 border-y border-border/70 py-3">
              <div className="min-w-0">
                <p className="text-[11px] text-muted-foreground">{t.home.sunSign}</p>
                <p className="mt-0.5 truncate font-display text-lg font-semibold leading-tight">
                  {natal.sun.sign.glyph} {pick(natal.sun.sign.name)}
                </p>
                <p className="text-[11px] text-muted-foreground tabular-nums">
                  {pick(ELEMENT_NAMES[natal.sun.sign.element])}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-muted-foreground">{t.home.moonSign}</p>
                <p className="mt-0.5 truncate font-display text-lg font-semibold leading-tight">
                  {natal.moon.sign.glyph} {pick(natal.moon.sign.name)}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {natal.moonSignUncertain ? "~" : formatDegree(natal.moon)}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-muted-foreground">{t.home.ascSign}</p>
                <p className="mt-0.5 truncate font-display text-lg font-semibold leading-tight">
                  {natal.ascendant
                    ? `${natal.ascendant.sign.glyph} ${pick(natal.ascendant.sign.name)}`
                    : "—"}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {natal.ascendant ? formatDegree(natal.ascendant) : t.common.unavailable}
                </p>
              </div>
            </div>
          ) : null}

          <div>
            <h2 className="text-xl font-semibold text-gold-soft">
              {publishedHoroscope ? publishedHoroscope.title : t.home.dailyTitle}
            </h2>
            <p className="mt-1.5 text-[15px] leading-relaxed text-foreground/90">
              {publishedHoroscope
                ? publishedHoroscope.body
                : pick(natal ? SAMPLE_DAILY[natal.sun.sign.id] : SAMPLE_GENERAL)}
            </p>
          </div>

          {publishedAnnouncement ? (
            <div className="rounded-xl border border-gold/25 bg-accent/35 px-4 py-3">
              <p className="text-xs font-semibold text-gold">{publishedAnnouncement.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-foreground/85">
                {publishedAnnouncement.body}
              </p>
            </div>
          ) : null}

          <div className="rounded-xl bg-secondary/45 px-4 py-3">
            <p className="text-[11px] font-medium text-gold">{t.home.morningMotivation}</p>
            <p className="mt-1 font-display text-lg leading-snug text-foreground">
              {pick(energy.motivation)}
            </p>
          </div>
        </div>
      </Panel>

      {/* Yıldızım AI quick prompt */}
      <Link
        to="/ai"
        className="card-celestial flex items-center justify-between gap-4 p-4 transition-transform active:scale-[0.98]"
      >
        <div className="flex min-w-0 items-center gap-3.5">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-gold-gradient text-primary-foreground shadow-glow">
            <Sparkles className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 font-display text-xl font-semibold leading-tight">
              <span className="truncate">{t.home.aiBannerTitle}</span>
              {!premium ? (
                <Crown className="size-3.5 shrink-0 text-gold" aria-hidden="true" />
              ) : null}
            </p>
            <p className="truncate text-xs text-muted-foreground">{t.home.aiBannerBody}</p>
          </div>
        </div>
        <ChevronRight className="size-5 shrink-0 text-gold" aria-hidden="true" />
      </Link>

      {/* Daily categories: Love / Career / Money / Health */}
      <section className="space-y-3">
        <SectionTitle
          action={
            <Link
              to="/readings"
              className="flex items-center text-xs text-gold whitespace-nowrap shrink-0"
            >
              {t.home.periodShortcut}
              <ChevronRight className="size-3.5" aria-hidden="true" />
            </Link>
          }
        >
          {t.home.categoriesTitle}
        </SectionTitle>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {dailyAreas.map(({ key, label, text, Icon }) => (
            <div key={key} className="card-celestial space-y-1.5 p-4">
              <p className="flex items-center gap-2 text-xs font-medium text-gold">
                <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                {label}
              </p>
              <p className="text-sm leading-relaxed text-foreground/90">{text}</p>
            </div>
          ))}
        </div>

        <Panel className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium text-gold">{t.home.luckyHours}</p>
            <p className="mt-1 font-display text-xl font-semibold tabular-nums">
              {energy.luckyHours}
            </p>
          </div>
          <div>
            <p className="flex items-center gap-1.5 text-xs font-medium text-gold-soft">
              <ShieldAlert className="size-3.5 shrink-0" aria-hidden="true" />
              {t.home.watchOut}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {pick(energy.watchOut)}
            </p>
          </div>
          <p className="text-[11px] text-muted-foreground sm:col-span-2">{t.home.reflectiveNote}</p>
        </Panel>
      </section>

      {/* Live sky movements (real ephemeris) */}
      <section className="space-y-3">
        <SectionTitle
          action={
            <Link
              to="/sky"
              className="flex items-center text-xs text-gold whitespace-nowrap shrink-0"
            >
              {t.home.seeAll}
              <ChevronRight className="size-3.5" aria-hidden="true" />
            </Link>
          }
        >
          {t.home.skyNow}
        </SectionTitle>
        <div className="grid grid-cols-2 gap-3">
          <Link
            to="/sky"
            className="card-celestial flex items-center gap-3 p-4 transition-transform active:scale-[0.98]"
          >
            <MoonDisc fraction={moonPhase.fraction} className="size-11 shrink-0" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold leading-snug">
                {t.home.moonNow(pick(skyMoon.sign.name))}
              </p>
              <p className="text-xs text-muted-foreground tabular-nums">
                {t.sky.illumination(Math.round(moonPhase.illumination * 100))}
              </p>
            </div>
          </Link>
          <Link
            to="/sky"
            className="card-celestial flex items-center gap-3 p-4 transition-transform active:scale-[0.98]"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent font-display text-2xl text-gold">
              {skySun.sign.glyph}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold leading-snug">
                {t.home.sunSeason(pick(skySun.sign.name))}
              </p>
              <p className="text-xs text-muted-foreground tabular-nums">{formatDegree(skySun)}</p>
            </div>
          </Link>
        </div>
        <p className="text-xs text-muted-foreground">
          {t.home.retroActive(retroPlanets.length)}
          {retroPlanets.length > 0 ? ` · ${retroPlanets.map((p) => pick(p.name)).join(", ")}` : ""}
        </p>
      </section>

      {/* Explore grid */}
      <section className="space-y-3">
        <SectionTitle>{t.home.explore}</SectionTitle>
        <div className="grid grid-cols-2 gap-3">
          {cards.map(({ to, f, Icon }) => (
            <Link
              key={to}
              to={to}
              className="card-celestial group flex min-h-24 flex-col justify-between p-4 transition-transform active:scale-[0.98]"
            >
              <Icon className="size-5 text-gold" aria-hidden="true" />
              <div className="mt-3">
                <p className="font-display text-lg font-semibold leading-tight">{f.name}</p>
                <p className="mt-0.5 text-xs leading-snug text-muted-foreground">{f.desc}</p>
              </div>
            </Link>
          ))}
        </div>
        <Link
          to="/readings"
          search={{ period: "monthly" }}
          className="card-celestial flex items-center justify-between gap-3 p-4 transition-transform active:scale-[0.98]"
        >
          <div className="flex items-center gap-3">
            <CalendarRange className="size-5 text-gold" aria-hidden="true" />
            <div>
              <p className="font-display text-lg font-semibold leading-tight">
                {t.features.monthly.name}
              </p>
              <p className="text-xs text-muted-foreground">{t.features.monthly.desc}</p>
            </div>
          </div>
          {!premium ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-gold">
              <Crown className="size-3.5" aria-hidden="true" />
              {t.common.premium}
            </span>
          ) : (
            <ChevronRight className="size-4 text-gold" aria-hidden="true" />
          )}
        </Link>
      </section>

      {!premium ? (
        <Panel className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="font-display text-xl font-semibold text-gold-gradient">
              {t.premium.title}
            </p>
            <p className="text-xs text-muted-foreground">{t.premium.subtitle}</p>
          </div>
          <Button asChild variant="gold" className="shrink-0 rounded-full">
            <Link to="/premium">{t.common.seePremium}</Link>
          </Button>
        </Panel>
      ) : null}

      <Disclaimer />
    </div>
  );
}
