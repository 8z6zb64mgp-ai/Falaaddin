import { createFileRoute, Link } from "@tanstack/react-router";
import { Briefcase, Camera, Heart, ImageUp, ShieldCheck, Sparkles, Wallet } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { toast } from "sonner";
import {
  Disclaimer,
  FieldError,
  IntegrationNotice,
  LoadingList,
  Panel,
  PremiumGate,
  Screen,
} from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { useApp } from "@/lib/app-context";
import { checkAccess, usedToday } from "@/lib/entitlements";
import { pageHead } from "@/lib/head";
import { useI18n } from "@/lib/i18n";
import { errorCode, getServices, type CoffeeAnalysisResult } from "@/lib/services";
import type { UploadedMedia } from "@/lib/types";
import { useReadings, useSaveReading } from "@/lib/use-readings";

export const Route = createFileRoute("/_authenticated/coffee")({
  head: () =>
    pageHead(
      "Kahve Falı",
      "Fincanının fotoğrafını yükle; yapay zekâ yalnızca gördüğü şekilleri yorumlar.",
    ),
  component: CoffeePage,
});

const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 8 * 1024 * 1024;
const MIN_WIDTH = 600;

function CoffeePage() {
  const { t, locale } = useI18n();
  const { session, premium, mode, guest, backendMode } = useApp();
  const needsSignInForLiveAi = guest && backendMode === "supabase";
  const readings = useReadings();
  const save = useSaveReading();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [quality, setQuality] = useState<"ok" | "small" | null>(null);
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [media, setMedia] = useState<UploadedMedia | null>(null);
  const [analysis, setAnalysis] = useState<CoffeeAnalysisResult | null>(null);
  const [apiMissing, setApiMissing] = useState(false);

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  const access = checkAccess("coffee", premium, usedToday(readings.data ?? [], "coffee"));

  const onPick = (e: ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    e.target.value = "";
    if (!picked) return;
    if (!ALLOWED.includes(picked.type)) return setError(t.coffee.badType);
    if (picked.size > MAX_BYTES) return setError(t.coffee.tooLarge);
    setError(undefined);
    setMedia(null);
    setAnalysis(null);
    setApiMissing(false);
    setQuality(null);
    if (preview) URL.revokeObjectURL(preview);
    const url = URL.createObjectURL(picked);
    setFile(picked);
    setPreview(url);
    const img = new Image();
    img.onload = () => setQuality(img.naturalWidth >= MIN_WIDTH ? "ok" : "small");
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError(t.coffee.badType);
      setFile(null);
      setPreview(null);
    };
    img.src = url;
  };

  const send = async () => {
    if (!file || !session || busy) return;
    if (needsSignInForLiveAi) {
      setError(t.coffee.guestRequiredBody);
      return;
    }
    setBusy(true);
    setError(undefined);
    setApiMissing(false);
    let stored: UploadedMedia | null = null;
    try {
      const services = getServices();
      const result = await services.coffeeAnalysis.analyze(file, locale);
      setAnalysis(result);

      try {
        stored = await services.media.saveCoffeePhoto(session.userId, file);
        setMedia(stored);
        await services.media.updateStatus(session.userId, stored.id, "analyzed");
      } catch {
        // Non-fatal: keep the reading result visible even if photo storage failed.
      }

      const formatted = [
        result.symbols.length > 0 ? `${t.coffee.symbolsLabel}: ${result.symbols.join(", ")}` : "",
        `${t.coffee.loveTitle}: ${result.love}`,
        `${t.coffee.careerTitle}: ${result.career}`,
        `${t.coffee.moneyTitle}: ${result.money}`,
        `${t.coffee.generalTitle}: ${result.general}`,
        result.interpretation,
      ]
        .filter(Boolean)
        .join("\n\n");

      save.mutate(
        {
          type: "coffee",
          locale,
          title:
            result.symbols.length > 0
              ? `${t.coffee.readingTitle} · ${result.symbols.slice(0, 3).join(", ")}`
              : t.coffee.readingTitle,
          input: { mediaId: stored?.id ?? null, status: "analyzed", symbols: result.symbols },
          resultText: formatted,
        },
        { onError: () => toast.error(t.common.errorGeneric) },
      );
    } catch (err) {
      const code = errorCode(err);
      if (code === "not_configured") {
        setApiMissing(true);
      } else if (code === "not_a_coffee_cup") {
        setError(t.coffee.notACup);
      } else if (code === "unauthorized") {
        setError(guest ? t.coffee.guestRequiredBody : t.common.signInRequired);
      } else if (code === "daily_limit") {
        setError(t.common.dailyLimit);
      } else if (code === "rate_limited") {
        setError(t.common.rateLimited);
      } else if (code === "premium_required") {
        setError(t.common.premiumRequired);
      } else if (code === "offline") {
        setError(t.common.offline);
      } else {
        setError(t.coffee.analysisFailed);
      }
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    if (preview) URL.revokeObjectURL(preview);
    setFile(null);
    setPreview(null);
    setMedia(null);
    setAnalysis(null);
    setApiMissing(false);
    setQuality(null);
    setError(undefined);
  };

  if (readings.isPending)
    return (
      <Screen title={t.coffee.title}>
        <LoadingList rows={2} />
      </Screen>
    );

  return (
    <Screen title={t.coffee.title} subtitle={t.coffee.intro}>
      {analysis ? (
        <div className="space-y-4" aria-live="polite">
          {preview ? (
            <img
              src={preview}
              alt={t.coffee.previewAlt}
              className="aspect-square w-full rounded-2xl border border-border object-cover"
            />
          ) : null}
          {media ? (
            <p className="flex items-start gap-2 rounded-xl border border-border bg-secondary/40 p-3 text-xs text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
              <span>{mode === "supabase" ? t.coffee.storedSecure : t.coffee.storedLocal}</span>
            </p>
          ) : null}

          <Panel className="space-y-3">
            {analysis.symbols.length > 0 ? (
              <>
                <p className="text-xs font-medium text-gold">{t.coffee.symbolsLabel}</p>
                <p className="font-display text-xl font-semibold text-foreground">
                  {analysis.symbols.join(" · ")}
                </p>
              </>
            ) : null}
            <p className="text-sm leading-relaxed text-foreground/90">{analysis.interpretation}</p>
          </Panel>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Panel className="space-y-1.5">
              <p className="flex items-center gap-2 text-xs font-medium text-gold">
                <Heart className="size-3.5" aria-hidden="true" />
                {t.coffee.loveTitle}
              </p>
              <p className="text-sm leading-relaxed text-foreground/90">{analysis.love}</p>
            </Panel>
            <Panel className="space-y-1.5">
              <p className="flex items-center gap-2 text-xs font-medium text-gold">
                <Briefcase className="size-3.5" aria-hidden="true" />
                {t.coffee.careerTitle}
              </p>
              <p className="text-sm leading-relaxed text-foreground/90">{analysis.career}</p>
            </Panel>
            <Panel className="space-y-1.5">
              <p className="flex items-center gap-2 text-xs font-medium text-gold">
                <Wallet className="size-3.5" aria-hidden="true" />
                {t.coffee.moneyTitle}
              </p>
              <p className="text-sm leading-relaxed text-foreground/90">{analysis.money}</p>
            </Panel>
            <Panel className="space-y-1.5">
              <p className="flex items-center gap-2 text-xs font-medium text-gold">
                <Sparkles className="size-3.5" aria-hidden="true" />
                {t.coffee.generalTitle}
              </p>
              <p className="text-sm leading-relaxed text-foreground/90">{analysis.general}</p>
            </Panel>
          </div>
          <Button variant="soft" size="xl" className="w-full" onClick={reset}>
            {t.coffee.another}
          </Button>
        </div>
      ) : !access.allowed ? (
        <PremiumGate reason={access.reason} />
      ) : (
        <>
          {needsSignInForLiveAi ? (
            <Panel className="space-y-3 border-gold/40 bg-accent/25">
              <p className="font-display text-lg font-semibold text-gold-soft">
                {t.coffee.guestRequiredTitle}
              </p>
              <p className="text-sm leading-relaxed text-foreground/85">
                {t.coffee.guestRequiredBody}
              </p>
              <Button asChild variant="gold" size="sm" className="rounded-full">
                <Link to="/auth">{t.common.signInCta}</Link>
              </Button>
            </Panel>
          ) : null}

          {apiMissing ? (
            <IntegrationNotice title={t.common.aiMissingTitle} body={t.common.aiMissingBody} />
          ) : null}

          <Panel>
            <h2 className="text-xl font-semibold">{t.coffee.tipsTitle}</h2>
            <ul className="mt-3 space-y-2.5">
              {t.coffee.tips.map((tip) => (
                <li
                  key={tip}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-muted-foreground"
                >
                  <Camera className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
                  {tip}
                </li>
              ))}
            </ul>
          </Panel>

          <input
            ref={inputRef}
            type="file"
            accept={ALLOWED.join(",")}
            className="sr-only"
            onChange={onPick}
            aria-label={t.coffee.choose}
          />

          {preview ? (
            <div className="space-y-3">
              <img
                src={preview}
                alt={t.coffee.previewAlt}
                className="aspect-square w-full rounded-2xl border border-border object-cover"
              />
              {quality ? (
                <p
                  className={`text-sm ${quality === "ok" ? "text-success" : "text-gold-soft"}`}
                  role="status"
                >
                  {quality === "ok" ? t.coffee.qualityOk : t.coffee.tooSmall}
                </p>
              ) : null}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-gold/50 bg-secondary/30 text-gold transition-colors hover:bg-secondary/50"
            >
              <ImageUp className="size-9" aria-hidden="true" />
              <span className="font-display text-xl font-semibold">{t.coffee.choose}</span>
              <span className="text-xs text-muted-foreground">JPEG · PNG · WebP · 8 MB</span>
            </button>
          )}

          <FieldError>{error}</FieldError>

          {preview ? (
            <div className="space-y-3">
              {needsSignInForLiveAi ? (
                <Button asChild variant="gold" size="xl" className="w-full">
                  <Link to="/auth">{t.common.signInCta}</Link>
                </Button>
              ) : (
                <Button variant="gold" size="xl" className="w-full" onClick={send} disabled={busy}>
                  <Sparkles className="size-4" aria-hidden="true" />
                  {busy ? t.coffee.sending : t.coffee.send}
                </Button>
              )}
              <Button
                variant="soft"
                size="xl"
                className="w-full"
                onClick={() => inputRef.current?.click()}
                disabled={busy}
              >
                {t.coffee.change}
              </Button>
            </div>
          ) : null}
        </>
      )}
      <Disclaimer />
    </Screen>
  );
}
