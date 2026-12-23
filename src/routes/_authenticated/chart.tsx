import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock, Crown, Sparkles } from "lucide-react";
import { useMemo } from "react";
import { NatalWheel } from "@/components/app/natal-wheel";
import { ShareStoryButton } from "@/components/app/story-share-sheet";
import { Disclaimer, Panel, PremiumGate, Screen, SectionTitle } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { useApp } from "@/lib/app-context";
import { calculateCurrentTransits, calculateNatalChart, formatDegree } from "@/lib/astro/ephemeris";
import { buildLifeThemes, MODALITY_NAMES } from "@/lib/astro/interpretations";
import { ELEMENT_NAMES, type Element, type Modality } from "@/lib/astro/zodiac";
import { checkAccess } from "@/lib/entitlements";
import { pageHead } from "@/lib/head";
import { useI18n } from "@/lib/i18n";
import type { StoryCardData } from "@/lib/share/story-card";

export const Route = createFileRoute("/_authenticated/chart")({
  head: () =>
    pageHead(
      "Doğum Haritası",
      "Gerçek astronomik efemeris ile hesaplanmış doğum haritası, gezegenler, 12 ev, açılar ve güncel transitler.",
    ),
  component: ChartPage,
});

function ChartPage() {
  const { t, pick, formatDate } = useI18n();
  const { profile, premium } = useApp();
  const chart = useMemo(() => calculateNatalChart(profile), [profile]);
  const transits = useMemo(() => (chart ? calculateCurrentTransits(chart) : null), [chart]);
  const themes = useMemo(() => (chart ? buildLifeThemes(chart) : null), [chart]);
  const detailedAccess = checkAccess("chart_detailed", premium);
  const transitsAccess = checkAccess("transits_advanced", premium);
  const bigThreeShareData = useMemo<StoryCardData | null>(() => {
    if (!chart) return null;
    const total = chart.planets.length + (chart.ascendant ? 1 : 0);
    const order: Element[] = ["fire", "earth", "air", "water"];
    return {
      kind: "big_three",
      dateLabel: formatDate(new Date(), { day: "numeric", month: "long", year: "numeric" }),
      displayName: profile?.displayName ?? undefined,
      showName: true,
      sun: {
        glyph: chart.sun.sign.glyph,
        name: pick(chart.sun.sign.name),
        degree: formatDegree(chart.sun),
      },
      moon: {
        glyph: chart.moon.sign.glyph,
        name: pick(chart.moon.sign.name),
        degree: chart.moonSignUncertain ? "~" : formatDegree(chart.moon),
      },
      asc: chart.ascendant
        ? {
            glyph: chart.ascendant.sign.glyph,
            name: pick(chart.ascendant.sign.name),
            degree: formatDegree(chart.ascendant),
          }
        : null,
      elements: order.map((el) => ({
        label: pick(ELEMENT_NAMES[el]),
        pct: Math.round((chart.elements[el] / total) * 100),
      })),
      cityLine:
        profile?.birthCity && profile?.birthCountry
          ? `${profile.birthCity}, ${profile.birthCountry}`
          : undefined,
    };
  }, [chart, formatDate, pick, profile]);

  if (!chart) {
    return (
      <Screen title={t.chart.title}>
        <Panel className="space-y-3 text-center">
          <p className="text-sm text-muted-foreground">{t.chart.missingData}</p>
          <Button asChild variant="gold">
            <Link to="/birth-profile">{t.home.completeProfileCta}</Link>
          </Button>
        </Panel>
      </Screen>
    );
  }

  const totalPlacements = chart.planets.length + (chart.ascendant ? 1 : 0);
  const planetNameById = new Map(chart.planets.map((p) => [p.id, pick(p.name)]));
  const elementOrder: Element[] = ["fire", "earth", "air", "water"];
  const modalityOrder: Modality[] = ["cardinal", "fixed", "mutable"];

  return (
    <Screen
      title={t.chart.title}
      action={bigThreeShareData ? <ShareStoryButton data={bigThreeShareData} compact /> : undefined}
    >
      <p className="text-xs leading-relaxed text-muted-foreground">{t.chart.ephemerisNote}</p>

      {/* Big Three */}
      <section className="space-y-3">
        <SectionTitle
          action={
            bigThreeShareData ? (
              <ShareStoryButton
                data={bigThreeShareData}
                variant="soft"
                className="h-9 min-h-9 px-3 text-xs"
              />
            ) : null
          }
        >
          {t.chart.bigThree}
        </SectionTitle>
        <div className="grid grid-cols-3 gap-2.5">
          <div className="card-celestial flex flex-col items-center gap-1.5 p-4 text-center">
            <p className="text-[11px] font-medium text-gold">{t.chart.sun}</p>
            <span className="grid size-12 place-items-center rounded-full bg-accent font-display text-2xl text-gold shadow-glow">
              {chart.sun.sign.glyph}
            </span>
            <p className="font-display text-lg font-semibold leading-none">
              {pick(chart.sun.sign.name)}
            </p>
            <p className="text-[11px] text-muted-foreground tabular-nums">
              {formatDegree(chart.sun)}
            </p>
          </div>

          <div className="card-celestial flex flex-col items-center gap-1.5 p-4 text-center">
            <p className="text-[11px] font-medium text-gold">{t.chart.moon}</p>
            <span className="grid size-12 place-items-center rounded-full bg-accent font-display text-2xl text-gold shadow-glow">
              {chart.moon.sign.glyph}
            </span>
            <p className="font-display text-lg font-semibold leading-none">
              {pick(chart.moon.sign.name)}
            </p>
            <p className="text-[11px] text-muted-foreground tabular-nums">
              {chart.moonSignUncertain ? "~" : formatDegree(chart.moon)}
            </p>
          </div>

          <div className="card-celestial flex flex-col items-center gap-1.5 p-4 text-center">
            <p className="text-[11px] font-medium text-gold">{t.chart.ascendant}</p>
            <span
              className={`grid size-12 place-items-center rounded-full font-display text-2xl ${
                chart.ascendant
                  ? "bg-accent text-gold shadow-glow"
                  : "border border-dashed border-border text-muted-foreground"
              }`}
            >
              {chart.ascendant ? (
                chart.ascendant.sign.glyph
              ) : (
                <Clock className="size-5" aria-hidden="true" />
              )}
            </span>
            {chart.ascendant ? (
              <>
                <p className="font-display text-lg font-semibold leading-none">
                  {pick(chart.ascendant.sign.name)}
                </p>
                <p className="text-[11px] text-muted-foreground tabular-nums">
                  {formatDegree(chart.ascendant)}
                </p>
              </>
            ) : (
              <>
                <p className="text-xs font-medium">{t.common.unavailable}</p>
                <p className="text-[10px] leading-snug text-muted-foreground">
                  {!chart.timeKnown ? t.chart.timeUnknown : t.chart.needsLocation}
                </p>
              </>
            )}
          </div>
        </div>

        {chart.moonSignUncertain ? (
          <p className="rounded-xl border border-dashed border-gold/40 p-3 text-xs leading-relaxed text-muted-foreground">
            {t.chart.moonUncertain}
          </p>
        ) : null}
      </section>

      {/* Interactive SVG Natal Wheel */}
      <Panel>
        <NatalWheel chart={chart} />
        <p className="mt-3 text-center text-xs leading-relaxed text-muted-foreground">
          {t.chart.wheelNote}
        </p>
        {chart.midheaven ? (
          <p className="mt-2 text-center text-xs text-gold-soft tabular-nums">
            {t.chart.midheaven}: {pick(chart.midheaven.sign.name)} {formatDegree(chart.midheaven)}
          </p>
        ) : null}
      </Panel>

      {/* Real Planet Positions */}
      <section className="space-y-3">
        <SectionTitle>{t.chart.planets}</SectionTitle>
        <Panel className="divide-y divide-border p-0">
          {chart.planets.map((p) => (
            <div
              key={p.id}
              className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3"
            >
              <span className="grid size-8 place-items-center rounded-full bg-accent font-display text-lg text-gold">
                {p.glyph}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium">
                  {pick(p.name)}
                  {p.retrograde ? (
                    <span className="ml-2 text-xs text-gold">· {t.chart.retro}</span>
                  ) : null}
                </p>
                <p className="text-xs text-muted-foreground">
                  {pick(ELEMENT_NAMES[p.sign.element])} · {pick(MODALITY_NAMES[p.sign.modality])}
                  {p.house ? ` · ${t.chart.house(p.house)}` : ""}
                </p>
              </div>
              <div className="text-right tabular-nums">
                <p className="text-sm font-semibold">
                  {p.sign.glyph} {pick(p.sign.name)}
                </p>
                <p className="text-xs text-muted-foreground">{formatDegree(p)}</p>
              </div>
            </div>
          ))}
        </Panel>
      </section>

      {/* Elements & Modalities */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Panel className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-gold-soft">{t.chart.elements}</h2>
          <div className="space-y-2.5">
            {elementOrder.map((el) => {
              const count = chart.elements[el];
              const pct = Math.round((count / totalPlacements) * 100);
              return (
                <div key={el} className="space-y-1">
                  <div className="flex justify-between text-xs tabular-nums">
                    <span>{pick(ELEMENT_NAMES[el])}</span>
                    <span className="text-muted-foreground">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                    <div
                      className="h-full rounded-full bg-gold-gradient"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>

        <Panel className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-gold-soft">
            {t.chart.modalities}
          </h2>
          <div className="space-y-2.5">
            {modalityOrder.map((mod) => {
              const count = chart.modalities[mod];
              const pct = Math.round((count / totalPlacements) * 100);
              return (
                <div key={mod} className="space-y-1">
                  <div className="flex justify-between text-xs tabular-nums">
                    <span>{pick(MODALITY_NAMES[mod])}</span>
                    <span className="text-muted-foreground">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                    <div
                      className="h-full rounded-full bg-gold-gradient"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>
      </section>

      {/* 12 Houses */}
      <section className="space-y-3">
        <SectionTitle>{t.chart.houses}</SectionTitle>
        {chart.houses ? (
          <Panel className="grid grid-cols-2 gap-x-4 gap-y-2.5 p-4 sm:grid-cols-3">
            {chart.houses.map((h) => (
              <div
                key={h.house}
                className="flex items-center justify-between border-b border-border/60 pb-1.5 text-xs tabular-nums"
              >
                <span className="text-muted-foreground">{t.chart.house(h.house)}</span>
                <span className="font-medium">
                  {h.sign.glyph} {pick(h.sign.name)}
                </span>
              </div>
            ))}
          </Panel>
        ) : (
          <Panel className="flex items-center gap-3 text-sm text-muted-foreground">
            <Clock className="size-5 shrink-0 text-gold" aria-hidden="true" />
            <span>{!chart.timeKnown ? t.chart.timeUnknown : t.chart.needsLocation}</span>
          </Panel>
        )}
      </section>

      {/* Natal Aspects */}
      <section className="space-y-3">
        <SectionTitle>{t.chart.aspects}</SectionTitle>
        <Panel className="divide-y divide-border p-0">
          {chart.aspects.slice(0, 14).map((asp, i) => (
            <div
              key={`${asp.a}-${asp.b}-${i}`}
              className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm"
            >
              <span className="truncate">
                {planetNameById.get(asp.a)} <span className="mx-1 text-gold">{asp.symbol}</span>{" "}
                {planetNameById.get(asp.b)}
              </span>
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                {t.chart.aspectNames[asp.type]} · {asp.orb}° · {t.chart.harmony[asp.harmony]}
              </span>
            </div>
          ))}
        </Panel>
      </section>

      {/* Detailed Life Themes & Live Transits (Premium-gated) */}
      <section className="space-y-3">
        <SectionTitle
          action={
            !premium ? (
              <span className="inline-flex items-center gap-1 text-xs text-gold">
                <Crown className="size-3.5" aria-hidden="true" />
                {t.common.premium}
              </span>
            ) : null
          }
        >
          {t.chart.analysis}
        </SectionTitle>
        {!detailedAccess.allowed ? (
          <PremiumGate reason={detailedAccess.reason} />
        ) : themes ? (
          <Panel className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-gold">{t.chart.personality}</h3>
              <p className="mt-1 text-sm leading-relaxed text-foreground/90">
                {pick(themes.personality)}
              </p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gold">{t.chart.loveRel}</h3>
              <p className="mt-1 text-sm leading-relaxed text-foreground/90">{pick(themes.love)}</p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gold">{t.chart.careerPath}</h3>
              <p className="mt-1 text-sm leading-relaxed text-foreground/90">
                {pick(themes.career)}
              </p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gold">{t.chart.growthTheme}</h3>
              <p className="mt-1 text-sm leading-relaxed text-foreground/90">
                {pick(themes.growth)}
              </p>
            </div>
          </Panel>
        ) : null}
      </section>

      <section className="space-y-3">
        <SectionTitle>{t.chart.transitsTitle}</SectionTitle>
        {!transitsAccess.allowed ? (
          <PremiumGate reason={transitsAccess.reason} />
        ) : transits && transits.aspects.length > 0 ? (
          <Panel className="divide-y divide-border p-0">
            {transits.aspects.map((tr, i) => (
              <div
                key={`${tr.transitPlanet}-${tr.natalPlanet}-${i}`}
                className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm"
              >
                <span className="truncate">
                  {t.chart.transitAspectLabel(
                    planetNameById.get(tr.transitPlanet) ?? tr.transitPlanet,
                    tr.symbol,
                    planetNameById.get(tr.natalPlanet) ?? tr.natalPlanet,
                    tr.orb,
                  )}
                </span>
                <span className="shrink-0 text-xs text-gold">{t.chart.harmony[tr.harmony]}</span>
              </div>
            ))}
          </Panel>
        ) : (
          <Panel className="text-sm text-muted-foreground">{t.chart.transitsEmpty}</Panel>
        )}
      </section>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Button asChild variant="gold" size="xl" className="w-full">
          <Link to="/ai">
            <Sparkles className="size-4" aria-hidden="true" />
            {t.home.aiBannerTitle}
          </Link>
        </Button>
        <Button asChild variant="soft" size="xl" className="w-full">
          <Link to="/birth-profile">{t.chart.editBirth}</Link>
        </Button>
      </div>
      <Disclaimer />
    </Screen>
  );
}
