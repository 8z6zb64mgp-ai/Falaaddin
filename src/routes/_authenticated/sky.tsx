import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { MoonDisc } from "@/components/app/moon";
import { ShareStoryButton } from "@/components/app/story-share-sheet";
import { Disclaimer, Panel, Screen, SectionTitle } from "@/components/app/ui";
import { calculateSkyPositions, formatDegree } from "@/lib/astro/ephemeris";
import { moonAt, upcomingPhases } from "@/lib/astro/moon";
import { ELEMENT_NAMES } from "@/lib/astro/zodiac";
import { pageHead } from "@/lib/head";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/sky")({
  head: () => pageHead("Gökyüzü", "Gerçek gezegen konumları, Ay evreleri ve güncel retro durumu."),
  component: SkyPage,
});

function SkyPage() {
  const { t, pick, formatDate } = useI18n();
  const now = useMemo(() => new Date(), []);
  const moon = useMemo(() => moonAt(now), [now]);
  const upcoming = useMemo(() => upcomingPhases(now), [now]);
  const sky = useMemo(() => calculateSkyPositions(now), [now]);
  const retros = sky.filter((p) => p.retrograde);

  const skySun = sky.find((p) => p.id === "sun");
  const skyMoon = sky.find((p) => p.id === "moon");

  return (
    <Screen
      title={t.sky.title}
      back={false}
      action={
        skySun && skyMoon ? (
          <ShareStoryButton
            compact
            data={{
              kind: "sky",
              dateLabel: formatDate(now, { day: "numeric", month: "long", year: "numeric" }),
              moonPhaseLabel: t.sky.phases[moon.phase],
              moonFraction: moon.fraction,
              illuminationPct: Math.round(moon.illumination * 100),
              moonSign: pick(skyMoon.sign.name),
              moonGlyph: skyMoon.sign.glyph,
              sunSign: pick(skySun.sign.name),
              sunGlyph: skySun.sign.glyph,
              sunDegree: `${pick(skySun.name)} ${formatDegree(skySun)}`,
              retroNames: retros.map((p) => pick(p.name)),
              phaseMeaning: t.sky.phaseMeaning[moon.phase],
            }}
          />
        ) : undefined
      }
    >
      <Panel className="flex flex-col items-center text-center">
        <p className="text-xs font-medium text-gold">{t.sky.moonTitle}</p>
        <MoonDisc fraction={moon.fraction} className="my-4 size-36" />
        <h2 className="text-3xl font-semibold">{t.sky.phases[moon.phase]}</h2>
        <p className="mt-1 text-sm text-gold-soft tabular-nums">
          {t.sky.illumination(Math.round(moon.illumination * 100))}
        </p>
        <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">
          {t.sky.phaseMeaning[moon.phase]}
        </p>
        <p className="mt-4 text-[11px] text-muted-foreground">{t.sky.approx}</p>
      </Panel>

      <section className="space-y-3">
        <SectionTitle>{t.sky.planetsNow}</SectionTitle>
        <Panel className="divide-y divide-border p-0">
          {sky.map((p) => (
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
                  {pick(ELEMENT_NAMES[p.sign.element])}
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

      <section className="space-y-3">
        <SectionTitle>{t.sky.upcoming}</SectionTitle>
        <div className="grid grid-cols-2 gap-3">
          {upcoming.map((u) => (
            <div key={u.date.toISOString()} className="card-celestial flex items-center gap-3 p-4">
              <MoonDisc fraction={moonAt(u.date).fraction} className="size-10 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-semibold leading-snug">{t.sky.phases[u.phase]}</p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  ≈ {formatDate(u.date, { day: "numeric", month: "long" })}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <SectionTitle>{t.sky.retroTitle}</SectionTitle>
        <Panel className="text-sm">
          {retros.length === 0 ? (
            <p className="text-muted-foreground">{t.sky.retroNone}</p>
          ) : (
            <p className="text-gold-soft">
              {t.sky.retroList(retros.map((p) => pick(p.name)).join(", "))}
            </p>
          )}
        </Panel>
        {t.sky.retros.map((r) => (
          <Panel key={r.planet}>
            <h3 className="text-xl font-semibold">{r.planet}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{r.body}</p>
          </Panel>
        ))}
      </section>
      <Disclaimer />
    </Screen>
  );
}
