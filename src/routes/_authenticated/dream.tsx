import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCheck, Send } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { DreamGuideAvatar } from "@/components/app/mystic-visuals";
import { ShareStoryButton } from "@/components/app/story-share-sheet";
import {
  Disclaimer,
  FieldError,
  LoadingList,
  Panel,
  PremiumGate,
  Screen,
  SectionTitle,
} from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useApp } from "@/lib/app-context";
import { matchDreamSymbols } from "@/lib/content/dreams";
import { checkAccess, usedToday } from "@/lib/entitlements";
import { pageHead } from "@/lib/head";
import { useI18n } from "@/lib/i18n";
import { getServices } from "@/lib/services";
import { useReadings, useSaveReading } from "@/lib/use-readings";

export const Route = createFileRoute("/_authenticated/dream")({
  head: () =>
    pageHead(
      "Rüya Yorumu",
      "Nihan ile sohbet ederek rüyanın sembollerini ve duygusal temalarını keşfet.",
    ),
  component: DreamPage,
});

const MAX = 2500;

interface DreamResult {
  source: "ai" | "dictionary";
  symbols: Array<{ name: string; meaning: string }>;
  emotionalThemes: string[];
  summary?: string;
  reflectionQuestions: string[];
}

function DreamPage() {
  const { t, pick, locale, formatDate } = useI18n();
  const { profile, premium, guest, backendMode } = useApp();
  const firstName = profile?.displayName?.trim().split(/\s+/)[0] || "";
  const needsSignInForLiveAi = guest && backendMode === "supabase";
  const readings = useReadings();
  const save = useSaveReading();
  const [text, setText] = useState("");
  const [mood, setMood] = useState("");
  const [submittedDream, setSubmittedDream] = useState<{
    text: string;
    mood?: string | undefined;
    time: string;
  } | null>(null);
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [apiMissing, setApiMissing] = useState(false);
  const [result, setResult] = useState<DreamResult | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const access = checkAccess("dream", premium, usedToday(readings.data ?? [], "dream"));
  const recentDreams = (readings.data ?? []).filter((r) => r.type === "dream").slice(0, 5);

  useEffect(() => {
    if (submittedDream || result || busy) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [submittedDream, result, busy, apiMissing]);

  const timeStamp = () => formatDate(new Date(), { hour: "2-digit", minute: "2-digit" });

  const runDictionaryFallback = (clean: string, cleanMood?: string) => {
    const matched = matchDreamSymbols(clean);
    const questions =
      matched.length > 0 ? matched.map((s) => pick(s.question)) : t.dream.generalQuestions;
    const res: DreamResult = {
      source: "dictionary",
      symbols: matched.map((s) => ({ name: pick(s.name), meaning: pick(s.meaning) })),
      emotionalThemes: [],
      reflectionQuestions: questions,
    };
    setApiMissing(false);
    setResult(res);
    const body = [
      ...res.symbols.map((s) => `${s.name}: ${s.meaning}`),
      `${t.dream.questions}:`,
      ...res.reflectionQuestions.map((q) => `• ${q}`),
    ].join("\n");
    save.mutate(
      {
        type: "dream",
        locale,
        title: t.dream.readingTitle,
        input: { text: clean, mood: cleanMood || undefined, source: "dictionary" },
        resultText: body,
      },
      { onError: () => toast.error(t.common.errorGeneric) },
    );
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const clean = text.trim();
    const cleanMood = mood.trim();
    if (clean.length < 20) return setError(t.dream.minLength);
    if (clean.length > MAX) return setError(t.dream.maxLength);
    setError(undefined);
    setApiMissing(false);
    setResult(null);
    setSubmittedDream({ text: clean, mood: cleanMood || undefined, time: timeStamp() });
    setBusy(true);

    try {
      const token = await getServices().auth.getAccessToken();
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;
      const res = await fetch("/api/ai/dream", {
        method: "POST",
        headers,
        body: JSON.stringify({
          dream: clean,
          mood: cleanMood || undefined,
          userName: profile?.displayName?.trim() || undefined,
          locale,
        }),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        code?: string;
        error?: string;
        analysis?: {
          symbols?: Array<{ name: string; meaning: string }>;
          emotionalThemes?: string[];
          summary?: string;
          reflectionQuestions?: string[];
        };
      };

      if (!res.ok) {
        if (res.status === 503 && payload.code === "api_key_missing") {
          setApiMissing(true);
          return;
        }
        if (res.status === 401) {
          setError(guest ? t.common.guestAiRequiredBody : t.common.signInRequired);
          return;
        }
        if (res.status === 403) {
          setError(t.common.premiumRequired);
          return;
        }
        if (res.status === 429 && payload.code === "daily_limit") {
          setError(t.common.dailyLimit);
          return;
        }
        if (res.status === 429) {
          setError(t.common.rateLimited);
          return;
        }
        setError(t.common.errorGeneric);
        return;
      }

      const a = payload.analysis;
      if (!a) {
        setError(t.common.errorGeneric);
        return;
      }
      const dreamResult: DreamResult = {
        source: "ai",
        symbols: Array.isArray(a.symbols)
          ? a.symbols.filter(
              (s): s is { name: string; meaning: string } =>
                Boolean(s) && typeof s.name === "string" && typeof s.meaning === "string",
            )
          : [],
        emotionalThemes: Array.isArray(a.emotionalThemes)
          ? a.emotionalThemes.filter((x): x is string => typeof x === "string")
          : [],
        ...(typeof a.summary === "string" ? { summary: a.summary } : {}),
        reflectionQuestions: Array.isArray(a.reflectionQuestions)
          ? a.reflectionQuestions.filter((x): x is string => typeof x === "string")
          : [],
      };
      setResult(dreamResult);
      const body = [
        ...(dreamResult.summary ? [dreamResult.summary] : []),
        ...(dreamResult.reflectionQuestions[0] ? ["", dreamResult.reflectionQuestions[0]] : []),
      ]
        .join("\n")
        .trim();
      save.mutate(
        {
          type: "dream",
          locale,
          title: t.dream.readingTitle,
          input: { text: clean, mood: cleanMood || undefined, source: "ai" },
          resultText: body,
        },
        { onError: () => toast.error(t.common.errorGeneric) },
      );
    } catch {
      setError(t.common.offline);
    } finally {
      setBusy(false);
    }
  };

  const resetDream = () => {
    setResult(null);
    setSubmittedDream(null);
    setText("");
    setMood("");
    setApiMissing(false);
    setError(undefined);
  };

  if (readings.isPending) {
    return (
      <Screen title={t.dream.title}>
        <LoadingList rows={2} />
      </Screen>
    );
  }

  return (
    <Screen title={t.dream.title} subtitle={t.dream.intro}>
      {/* Intimate Conversational Dream Room with Nihan */}
      <div className="relative overflow-hidden rounded-3xl border border-gold/25 bg-gradient-to-b from-[#1e1234] via-[#140c24] to-[#0f091b] shadow-card">
        {/* Guide Header Bar */}
        <div className="flex items-center justify-between gap-3 border-b border-gold/15 bg-[#190f2c]/80 px-4 py-3 backdrop-blur-md">
          <div className="flex min-w-0 items-center gap-3">
            <DreamGuideAvatar size="md" />
            <div className="min-w-0">
              <p className="truncate font-display text-xl font-semibold leading-tight text-foreground">
                {t.dream.guideName}
              </p>
              <p className="truncate text-xs text-gold-soft/80">{t.dream.guideRole}</p>
            </div>
          </div>
          {submittedDream || result ? (
            <button
              type="button"
              onClick={resetDream}
              className="shrink-0 rounded-full border border-gold/30 px-3 py-1.5 text-[11px] font-medium text-gold-soft transition-colors hover:border-gold/60 hover:bg-accent/50"
            >
              {t.dream.newDream}
            </button>
          ) : null}
        </div>

        {/* Message Thread */}
        <div className="space-y-5 px-4 py-5" aria-live="polite">
          {/* Day separator */}
          <div className="flex justify-center">
            <span className="text-[11px] font-medium text-muted-foreground">
              {t.dream.todayLabel}
            </span>
          </div>

          {/* Nihan's opening greeting */}
          <div className="space-y-1.5 pr-4">
            <div className="flex items-center gap-2">
              <DreamGuideAvatar size="sm" />
              <span className="text-xs font-semibold text-gold-soft">{t.dream.guideName}</span>
            </div>
            <p className="pl-10 text-[15px] leading-relaxed text-foreground/90">
              {firstName ? t.dream.guideGreetingNamed(firstName) : t.dream.guideGreeting}
            </p>
          </div>

          {/* User's dream message bubble (right-aligned) */}
          {submittedDream ? (
            <div className="animate-rise ml-8 rounded-2xl rounded-br-sm border border-gold/25 bg-[#2a1d42]/80 px-4 py-3.5 text-sm leading-relaxed text-foreground">
              {submittedDream.mood ? (
                <p className="mb-1.5 text-[11px] font-medium text-gold-soft">
                  {submittedDream.mood}
                </p>
              ) : null}
              <p className="whitespace-pre-line">{submittedDream.text}</p>
              <div className="mt-2 flex items-center justify-end gap-1 text-[10px] text-muted-foreground tabular-nums">
                <span>{submittedDream.time}</span>
                <CheckCheck className="size-3.5 text-gold" aria-hidden="true" />
              </div>
            </div>
          ) : null}

          {/* Typing / analyzing indicator */}
          {busy ? (
            <div className="animate-rise flex items-center gap-2.5 pr-4">
              <DreamGuideAvatar size="sm" />
              <p className="text-sm text-gold-soft/90">{t.dream.guideThinking}</p>
            </div>
          ) : null}

          {/* Honest reply when live GEMINI_API_KEY is missing */}
          {apiMissing && submittedDream ? (
            <div className="animate-rise space-y-2.5 pr-3">
              <div className="flex items-center gap-2">
                <DreamGuideAvatar size="sm" />
                <span className="text-xs font-semibold text-gold-soft">{t.dream.guideName}</span>
              </div>
              <div className="space-y-3 pl-10">
                <p className="text-[15px] leading-relaxed text-foreground/90">
                  {t.dream.guideApiMissing}
                </p>
                <Button
                  type="button"
                  variant="gold"
                  size="sm"
                  className="min-h-10 rounded-full"
                  onClick={() => runDictionaryFallback(submittedDream.text, submittedDream.mood)}
                >
                  {t.dream.useDictionary}
                </Button>
              </div>
            </div>
          ) : null}

          {/* Conversational Interpretation from Nihan */}
          {result ? (
            <div className="animate-rise space-y-3 pr-2">
              <div className="flex items-center gap-2">
                <DreamGuideAvatar size="sm" />
                <span className="text-xs font-semibold text-gold-soft">{t.dream.guideName}</span>
                {result.source === "dictionary" ? (
                  <span className="text-[11px] text-muted-foreground">· {t.common.example}</span>
                ) : null}
              </div>

              <div className="space-y-4 pl-10 text-[15px] leading-relaxed text-foreground/92">
                {result.source === "ai" ? (
                  <>
                    {result.summary ? (
                      <p className="whitespace-pre-line">{result.summary}</p>
                    ) : null}

                    {result.reflectionQuestions[0] ? (
                      <div className="space-y-1.5 border-t border-gold/15 pt-3">
                        <p className="text-xs font-medium text-gold">
                          {t.dream.guideQuestionsIntro}
                        </p>
                        <p className="font-display text-lg leading-snug text-gold-soft">
                          “{result.reflectionQuestions[0]}”
                        </p>
                      </div>
                    ) : null}
                  </>
                ) : (
                  <>
                    <p className="text-foreground/85">{t.dream.guideDictIntro}</p>

                    {result.symbols.length === 0 ? (
                      <p className="text-muted-foreground">{t.dream.noThemes}</p>
                    ) : (
                      <div className="space-y-3">
                        {result.symbols.map((s, idx) => (
                          <p key={`${s.name}-${idx}`}>
                            <span className="font-display text-lg font-semibold text-gold-soft">
                              {s.name}:
                            </span>{" "}
                            {s.meaning}
                          </p>
                        ))}
                      </div>
                    )}

                    {result.reflectionQuestions.length > 0 ? (
                      <div className="space-y-2 border-t border-gold/15 pt-3">
                        <p className="text-xs font-medium text-gold">
                          {t.dream.guideQuestionsIntro}
                        </p>
                        {result.reflectionQuestions.map((q, idx) => (
                          <p
                            key={`${q}-${idx}`}
                            className="font-display text-lg leading-snug text-gold-soft"
                          >
                            “{q}”
                          </p>
                        ))}
                      </div>
                    ) : null}
                  </>
                )}

                <div className="flex flex-wrap items-center gap-2.5 pt-2">
                  <ShareStoryButton
                    variant="gold"
                    className="h-10 min-h-10 px-4 text-xs"
                    data={{
                      kind: "dream",
                      dateLabel: formatDate(new Date(), {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      }),
                      symbolName: result.symbols[0]?.name ?? t.dream.readingTitle,
                      symbolMeaning:
                        result.symbols[0]?.meaning ?? result.summary ?? t.dream.noThemes,
                      themes: result.emotionalThemes,
                      question: result.reflectionQuestions[0] ?? t.dream.generalQuestions[0] ?? "",
                    }}
                  />
                  <Button
                    type="button"
                    variant="soft"
                    size="sm"
                    className="h-10 min-h-10 rounded-full px-4 text-xs"
                    onClick={resetDream}
                  >
                    {t.dream.newDream}
                  </Button>
                </div>
              </div>
            </div>
          ) : null}

          <div ref={endRef} />
        </div>

        {/* Composer Dock (visible before reading completes) */}
        {!result ? (
          needsSignInForLiveAi ? (
            <div className="space-y-3 border-t border-gold/15 bg-[#160d28]/90 p-4 backdrop-blur-md">
              <p className="text-sm leading-relaxed text-foreground/85">
                {t.common.guestAiRequiredBody}
              </p>
              <Button asChild variant="gold" size="sm" className="rounded-full">
                <Link to="/auth">{t.common.signInCta}</Link>
              </Button>
            </div>
          ) : !access.allowed ? (
            <div className="border-t border-gold/15 p-4">
              <PremiumGate reason={access.reason} />
            </div>
          ) : (
            <form
              onSubmit={submit}
              noValidate
              className="space-y-2.5 border-t border-gold/15 bg-[#160d28]/90 p-4 backdrop-blur-md"
            >
              <div>
                <Label htmlFor="dream-mood" className="sr-only">
                  {t.dream.moodLabel}
                </Label>
                <Input
                  id="dream-mood"
                  value={mood}
                  maxLength={40}
                  disabled={busy}
                  placeholder={t.dream.moodPlaceholder}
                  onChange={(e) => setMood(e.target.value)}
                  className="h-10 rounded-xl border-gold/20 bg-background/40 text-xs"
                />
              </div>

              <div className="flex items-end gap-2.5">
                <div className="min-w-0 flex-1">
                  <Label htmlFor="dream" className="sr-only">
                    {t.dream.title}
                  </Label>
                  <Textarea
                    id="dream"
                    value={text}
                    disabled={busy}
                    onChange={(e) => setText(e.target.value)}
                    maxLength={MAX}
                    rows={3}
                    placeholder={t.dream.placeholder}
                    aria-invalid={!!error}
                    className="min-h-20 resize-none rounded-2xl border-gold/25 bg-background/45 px-3.5 py-2.5 text-base leading-relaxed md:text-base"
                  />
                </div>
                <Button
                  type="submit"
                  variant="gold"
                  size="icon"
                  disabled={busy}
                  aria-label={t.dream.sendLabel}
                  className="size-12 shrink-0 rounded-full shadow-glow"
                >
                  <Send className="size-5" aria-hidden="true" />
                </Button>
              </div>

              <div className="flex items-center justify-between gap-3 text-[11px] text-muted-foreground">
                <FieldError>{error}</FieldError>
                <span className="ml-auto tabular-nums">
                  {text.length}/{MAX}
                </span>
              </div>
            </form>
          )
        ) : null}
      </div>

      {/* Recent Dreams */}
      <section className="space-y-3 pt-2">
        <SectionTitle>{t.dream.recentTitle}</SectionTitle>
        {recentDreams.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t.history.empty}</p>
        ) : (
          <Panel className="divide-y divide-border p-0">
            {recentDreams.map((r) => (
              <div key={r.id} className="px-4 py-3">
                <p className="text-xs text-gold tabular-nums">
                  {formatDate(r.createdAt, {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
                <p className="truncate text-sm text-foreground/90">
                  {typeof r.input["text"] === "string" ? r.input["text"] : r.title}
                </p>
              </div>
            ))}
          </Panel>
        )}
      </section>
      <Disclaimer />
    </Screen>
  );
}
