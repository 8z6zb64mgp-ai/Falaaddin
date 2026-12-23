import { createFileRoute } from "@tanstack/react-router";
import { Crown } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { StarMark } from "@/components/app/brand";
import { ShareStoryButton } from "@/components/app/story-share-sheet";
import { TarotCardArt } from "@/components/app/tarot-art";
import { Disclaimer, Panel, PremiumGate, Screen, SectionTitle } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { useApp } from "@/lib/app-context";
import { calculateNatalChart } from "@/lib/astro/ephemeris";
import { drawCards, type DrawnCard } from "@/lib/content/tarot";
import { checkAccess } from "@/lib/entitlements";
import { pageHead } from "@/lib/head";
import { useI18n } from "@/lib/i18n";
import { useReadings, useSaveReading } from "@/lib/use-readings";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/tarot")({
  head: () => pageHead("Tarot", "Günlük tek kart ve üç kart açılımları: geçmiş, şimdi, gelecek."),
  component: TarotPage,
});

type Topic = "general" | "love" | "career";

function TarotPage() {
  const { t, pick, locale, formatDate } = useI18n();
  const { profile, premium } = useApp();
  const readings = useReadings();
  const save = useSaveReading();
  const [spread, setSpread] = useState<1 | 3>(1);
  const [topic, setTopic] = useState<Topic>("general");
  const [drawn, setDrawn] = useState<DrawnCard[] | null>(null);
  const access = checkAccess(spread === 1 ? "tarot_one_card" : "tarot_three_cards", premium);
  const sun = useMemo(() => calculateNatalChart(profile)?.sun ?? null, [profile]);
  const recentTarot = (readings.data ?? []).filter((r) => r.type === "tarot").slice(0, 5);

  const positionLabel = (i: number, count: number) =>
    count === 1 ? t.tarot.single : (t.tarot.positions[i] ?? "");

  const draw = () => {
    if (!access.allowed) return;
    const cards = drawCards(spread);
    setDrawn(cards);
    const topicLabel = t.tarot.topics[topic];
    const personalLine = sun ? `\n\n${t.tarot.personalNote(pick(sun.sign.name))}` : "";
    const text =
      `[${topicLabel}]\n\n` +
      cards
        .map((d, i) => {
          const orientation = d.reversed ? t.tarot.reversed : t.tarot.upright;
          return `${positionLabel(i, cards.length)}: ${pick(d.card.name)} (${orientation})\n${pick(d.reversed ? d.card.reversed : d.card.upright)}\n${pick(d.card.question)}`;
        })
        .join("\n\n") +
      personalLine;
    save.mutate(
      {
        type: "tarot",
        locale,
        title: `${topicLabel} · ${cards.map((d) => pick(d.card.name)).join(" · ")}`,
        input: {
          spread,
          topic,
          cards: cards.map((d) => ({ id: d.card.id, reversed: d.reversed })),
        },
        resultText: text,
      },
      {
        onSuccess: () => toast.success(t.tarot.savedNote),
        onError: () => toast.error(t.tarot.notSaved),
      },
    );
  };

  const option = (value: 1 | 3, name: string, desc: string) => (
    <button
      type="button"
      onClick={() => {
        setSpread(value);
        setDrawn(null);
      }}
      aria-pressed={spread === value}
      className={cn(
        "card-celestial flex-1 p-4 text-left transition-colors",
        spread === value ? "border-gold shadow-glow" : "opacity-80",
      )}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="font-display text-xl font-semibold">{name}</span>
        {value === 3 && !premium ? (
          <Crown className="size-4 text-gold" aria-label={t.common.premium} />
        ) : null}
      </span>
      <span className="mt-1 block text-xs text-muted-foreground">{desc}</span>
    </button>
  );

  return (
    <Screen title={t.tarot.title} subtitle={t.tarot.intro}>
      <div className="flex gap-3">
        {option(1, t.tarot.one, t.tarot.oneDesc)}
        {option(3, t.tarot.three, t.tarot.threeDesc)}
      </div>

      {/* Topic focus selector: General / Love / Career */}
      <div className="space-y-2">
        <p className="text-xs font-medium text-muted-foreground">{t.tarot.focusLabel}</p>
        <div className="grid grid-cols-3 gap-2 rounded-xl bg-secondary/50 p-1">
          {(["general", "love", "career"] as const).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={topic === k}
              onClick={() => {
                setTopic(k);
                setDrawn(null);
              }}
              className={cn(
                "rounded-lg px-2 py-2 text-xs font-medium transition-colors",
                topic === k
                  ? "bg-gold-gradient text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t.tarot.topics[k]}
            </button>
          ))}
        </div>
      </div>

      {!access.allowed ? (
        <PremiumGate reason={access.reason} />
      ) : (
        <>
          {!drawn ? (
            <div className="flex justify-center gap-3 py-4" aria-hidden="true">
              {Array.from({ length: spread }, (_, i) => (
                <div
                  key={i}
                  className="grid aspect-[2/3] w-24 place-items-center rounded-xl border border-gold/50 bg-accent text-gold shadow-glow"
                >
                  <StarMark className="size-9" />
                </div>
              ))}
            </div>
          ) : null}
          <Button variant="gold" size="xl" className="w-full" onClick={draw}>
            {drawn ? t.tarot.drawAgain : t.tarot.draw}
          </Button>
        </>
      )}

      {drawn && access.allowed ? (
        <div className="space-y-4" aria-live="polite">
          {drawn.map((d, i) => {
            const artId =
              (
                {
                  6: "lovers",
                  9: "hermit",
                  10: "wheel",
                  16: "tower",
                  17: "star",
                  18: "moon",
                  19: "sun",
                  21: "world",
                } as Record<number, string>
              )[d.card.id] ?? String(d.card.id);
            return (
              <Panel key={d.card.id} className="animate-rise">
                <div className="flex items-start gap-4">
                  <TarotCardArt
                    cardId={artId}
                    numeral={d.card.numeral}
                    reversed={d.reversed}
                    className="w-20"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-gold">
                      {positionLabel(i, drawn.length)} · {t.tarot.topics[topic]}
                    </p>
                    <h2 className="mt-0.5 text-2xl font-semibold leading-tight">
                      {pick(d.card.name)}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {d.reversed ? t.tarot.reversed : t.tarot.upright}
                    </p>
                  </div>
                </div>
                <p className="mt-4 text-[15px] leading-relaxed text-foreground/90">
                  {pick(d.reversed ? d.card.reversed : d.card.upright)}
                </p>
                <div className="mt-4 rounded-xl bg-secondary/50 p-3">
                  <p className="text-xs font-medium text-gold">{t.tarot.reflection}</p>
                  <p className="mt-1 font-display text-lg leading-snug">{pick(d.card.question)}</p>
                </div>
                <div className="mt-4 flex justify-end">
                  <ShareStoryButton
                    label={drawn.length > 1 ? t.share.shareTarotCard(i + 1) : t.share.button}
                    data={{
                      kind: "tarot",
                      dateLabel: formatDate(new Date(), {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      }),
                      topicLabel: t.tarot.topics[topic],
                      positionLabel: positionLabel(i, drawn.length),
                      cardId: artId,
                      numeral: d.card.numeral,
                      cardName: pick(d.card.name),
                      reversed: d.reversed,
                      meaning: pick(d.reversed ? d.card.reversed : d.card.upright),
                      question: pick(d.card.question),
                    }}
                  />
                </div>
              </Panel>
            );
          })}
          {sun ? (
            <p className="text-center text-xs text-gold-soft">
              {t.tarot.personalNote(pick(sun.sign.name))}
            </p>
          ) : null}
          <p className="text-center text-sm text-muted-foreground">{t.tarot.closing}</p>
        </div>
      ) : null}

      <section className="space-y-3 pt-2">
        <SectionTitle>{t.tarot.recentTitle}</SectionTitle>
        {recentTarot.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t.tarot.emptyRecent}</p>
        ) : (
          <Panel className="divide-y divide-border p-0">
            {recentTarot.map((r) => (
              <div key={r.id} className="px-4 py-3">
                <p className="text-xs text-gold tabular-nums">
                  {formatDate(r.createdAt, {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
                <p className="truncate font-display text-lg font-semibold">{r.title}</p>
              </div>
            ))}
          </Panel>
        )}
      </section>
      <Disclaimer />
    </Screen>
  );
}
