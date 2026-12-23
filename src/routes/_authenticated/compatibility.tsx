import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ShareStoryButton } from "@/components/app/story-share-sheet";
import { Disclaimer, FieldError, Panel, Screen } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useApp } from "@/lib/app-context";
import { calculateNatalChart } from "@/lib/astro/ephemeris";
import { ELEMENT_NAMES, elementHarmony, getSign, SIGNS, type SignId } from "@/lib/astro/zodiac";
import { pageHead } from "@/lib/head";
import { useI18n } from "@/lib/i18n";
import { useSaveReading } from "@/lib/use-readings";

export const Route = createFileRoute("/_authenticated/compatibility")({
  head: () =>
    pageHead("Uyum", "İki Güneş burcunun elementlerine göre düşünmen için bir uyum bakışı."),
  component: CompatibilityPage,
});

function SignSelect({
  id,
  label,
  value,
  onChange,
  hint,
}: {
  id: string;
  label: string;
  value: SignId | "";
  onChange: (v: SignId) => void;
  hint?: string | undefined;
}) {
  const { t, pick } = useI18n();
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={(v) => onChange(v as SignId)}>
        <SelectTrigger
          id={id}
          className="mt-2 h-12 rounded-xl border-input bg-secondary/40 px-4 text-base"
        >
          <SelectValue placeholder={t.compat.choose} />
        </SelectTrigger>
        <SelectContent>
          {SIGNS.map((s) => (
            <SelectItem key={s.id} value={s.id}>
              <span className="mr-2 text-gold">{s.glyph}</span>
              {pick(s.name)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {hint ? <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function CompatibilityPage() {
  const { t, pick, locale, formatDate } = useI18n();
  const { profile } = useApp();
  const save = useSaveReading();
  const natal = useMemo(() => calculateNatalChart(profile), [profile]);
  const own = natal?.sun.sign.id ?? "";
  const [aOverride, setAOverride] = useState<SignId | "" | null>(null);
  const a = aOverride ?? own;
  const setA = (v: SignId) => setAOverride(v);
  useEffect(() => {
    setAOverride(null);
  }, [own]);
  const [b, setB] = useState<SignId | "">("");
  const [error, setError] = useState<string | undefined>();
  const [shown, setShown] = useState<{ a: SignId; b: SignId } | null>(null);

  const show = () => {
    if (!a || !b) return setError(t.compat.needBoth);
    setError(undefined);
    setShown({ a, b });
    const sa = getSign(a);
    const sb = getSign(b);
    const level = t.compat.levels[elementHarmony(sa.element, sb.element)];
    save.mutate(
      {
        type: "compatibility",
        locale,
        title: t.compat.readingTitle(pick(sa.name), pick(sb.name)),
        input: { a, b },
        resultText: `${level.name}\n${level.body}`,
      },
      { onError: () => toast.error(t.common.errorGeneric) },
    );
    return undefined;
  };

  const sa = shown ? getSign(shown.a) : null;
  const sb = shown ? getSign(shown.b) : null;
  const level = sa && sb ? t.compat.levels[elementHarmony(sa.element, sb.element)] : null;

  return (
    <Screen title={t.compat.title} subtitle={t.compat.intro}>
      <div className="space-y-4">
        <SignSelect
          id="sign-a"
          label={t.compat.you}
          value={a}
          onChange={(v) => {
            setA(v);
            setShown(null);
          }}
          hint={own && a === own ? t.compat.fromProfile : undefined}
        />
        <SignSelect
          id="sign-b"
          label={t.compat.partner}
          value={b}
          onChange={(v) => {
            setB(v);
            setShown(null);
          }}
        />
        <FieldError>{error}</FieldError>
        <Button variant="gold" size="xl" className="w-full" onClick={show}>
          {t.compat.show}
        </Button>
      </div>

      {sa && sb && level ? (
        <div className="space-y-4 animate-rise" aria-live="polite">
          <Panel className="text-center">
            <div className="flex items-center justify-center gap-4">
              {[sa, sb].map((s, i) => (
                <div key={`${s.id}-${i}`} className="flex flex-col items-center gap-1">
                  <span className="grid size-16 place-items-center rounded-full bg-accent font-display text-4xl text-gold shadow-glow">
                    {s.glyph}
                  </span>
                  <span className="text-sm font-semibold">{pick(s.name)}</span>
                  <span className="text-xs text-muted-foreground">
                    {pick(ELEMENT_NAMES[s.element])}
                  </span>
                </div>
              ))}
            </div>
            <h2 className="mt-5 text-3xl font-semibold text-gold-gradient">{level.name}</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-foreground/90">{level.body}</p>
            <div className="mt-5 flex justify-center">
              <ShareStoryButton
                data={{
                  kind: "compatibility",
                  dateLabel: formatDate(new Date(), {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  }),
                  a: {
                    glyph: sa.glyph,
                    name: pick(sa.name),
                    element: pick(ELEMENT_NAMES[sa.element]),
                  },
                  b: {
                    glyph: sb.glyph,
                    name: pick(sb.name),
                    element: pick(ELEMENT_NAMES[sb.element]),
                  },
                  harmonyTitle: level.name,
                  harmonyBody: level.body,
                }}
              />
            </div>
          </Panel>
          <Panel>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">
              {t.compat.question}
            </p>
            <ul className="mt-3 space-y-3">
              {t.compat.questions.map((q) => (
                <li key={q} className="font-display text-lg leading-snug">
                  {q}
                </li>
              ))}
            </ul>
          </Panel>
          <p className="rounded-xl border border-dashed border-border p-3 text-xs leading-relaxed text-muted-foreground">
            {t.compat.fullNote}
          </p>
        </div>
      ) : null}
      <Disclaimer />
    </Screen>
  );
}
