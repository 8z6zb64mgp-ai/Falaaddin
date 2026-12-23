import { Copy, Download, MessageCircle, Share2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { useI18n } from "@/lib/i18n";
import {
  buildShareCaption,
  canvasToPngBlob,
  renderStoryCardCanvas,
  type StoryCardData,
  type StoryFormat,
  type StoryTheme,
  type StoryTextBundle,
} from "@/lib/share/story-card";
import { cn } from "@/lib/utils";

const THEME_SWATCHES: Record<StoryTheme, string> = {
  midnight: "bg-gradient-to-br from-[#23193f] to-[#0b0716]",
  velvet: "bg-gradient-to-br from-[#3a1a4e] to-[#130820]",
  gold: "bg-gradient-to-br from-[#47331f] to-[#150f0a]",
};

function useStoryLabels(): StoryTextBundle {
  const { t } = useI18n();
  return useMemo(
    () => ({
      brandName: t.common.appName,
      tagline: t.common.tagline,
      bigThreeLabel: t.share.bigThreeLabel,
      sunLabel: t.chart.sun,
      moonLabel: t.chart.moon,
      ascLabel: t.chart.ascendant,
      timeUnknownShort: t.share.timeUnknownShort,
      elementsLabel: t.chart.elements,
      upright: t.tarot.upright,
      reversed: t.tarot.reversed,
      reflectionLabel: t.tarot.reflection,
      dailyEnergyLabel: t.share.dailyEnergyLabel,
      focusHoursLabel: t.home.luckyHours,
      compatibilityLabel: t.share.compatibilityLabel,
      dreamLabel: t.share.dreamLabel,
      skyLabel: t.share.skyLabel,
      illuminationLabel: t.sky.illumination,
      retroCountLabel: t.share.retroCountLabel,
      disclaimerShort: t.share.disclaimerShort,
    }),
    [t],
  );
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function StoryShareSheet({
  open,
  onOpenChange,
  data,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  data: StoryCardData;
}) {
  const { t, locale } = useI18n();
  const labels = useStoryLabels();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [format, setFormat] = useState<StoryFormat>("story");
  const [theme, setTheme] = useState<StoryTheme>("midnight");
  const [showName, setShowName] = useState(true);
  const [busy, setBusy] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [canFileShare, setCanFileShare] = useState(false);

  const effectiveData = useMemo<StoryCardData>(() => {
    if (data.kind === "big_three") {
      return { ...data, showName };
    }
    return data;
  }, [data, showName]);

  const caption = useMemo(() => buildShareCaption(effectiveData, labels), [effectiveData, labels]);

  const whatsappHref = useMemo(
    () => `https://wa.me/?text=${encodeURIComponent(caption)}`,
    [caption],
  );

  const filename = useMemo(() => `yildizim-${format}-${data.kind}.png`, [format, data.kind]);

  // Detect Web Share API file support client-side only (SSR-safe)
  useEffect(() => {
    if (typeof navigator === "undefined" || typeof navigator.share !== "function") {
      setCanFileShare(false);
      return;
    }
    try {
      const dummy = new File([""], "card.png", { type: "image/png" });
      setCanFileShare(
        typeof navigator.canShare === "function" && navigator.canShare({ files: [dummy] }),
      );
    } catch {
      setCanFileShare(false);
    }
  }, []);

  // Re-render preview whenever open, format, theme, or card data changes
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setRendering(true);
    const frame = window.requestAnimationFrame(() => {
      const canvas = canvasRef.current;
      if (!canvas || cancelled) {
        setRendering(false);
        return;
      }
      void renderStoryCardCanvas(canvas, effectiveData, labels, { format, theme, locale })
        .catch(() => {
          if (!cancelled) toast.error(t.share.exportError);
        })
        .finally(() => {
          if (!cancelled) setRendering(false);
        });
    });
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
    };
  }, [open, effectiveData, labels, format, theme, locale, t.share.exportError]);

  const handleDownload = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setBusy(true);
    try {
      await renderStoryCardCanvas(canvas, effectiveData, labels, { format, theme, locale });
      const blob = await canvasToPngBlob(canvas);
      downloadBlob(blob, filename);
      toast.success(t.share.downloaded);
    } catch {
      toast.error(t.share.exportError);
    } finally {
      setBusy(false);
    }
  };

  const handleNativeShare = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setBusy(true);
    try {
      await renderStoryCardCanvas(canvas, effectiveData, labels, { format, theme, locale });
      const blob = await canvasToPngBlob(canvas);
      const file = new File([blob], filename, { type: "image/png" });
      if (
        typeof navigator !== "undefined" &&
        typeof navigator.share === "function" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
          title: t.common.appName,
          text: caption,
        });
        toast.success(t.share.shared);
      } else {
        downloadBlob(blob, filename);
        toast.success(t.share.downloaded);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        // User dismissed native share sheet cleanly
        return;
      }
      toast.error(t.share.exportError);
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(caption);
      toast.success(t.share.copied);
    } catch {
      toast.error(t.common.errorGeneric);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] max-w-md overflow-y-auto rounded-3xl border-border bg-card p-5">
        <DialogHeader className="pr-6 text-left">
          <DialogTitle className="font-display text-2xl font-semibold text-gold-soft">
            {t.share.dialogTitle}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed text-muted-foreground">
            {t.share.dialogSubtitle}
          </DialogDescription>
        </DialogHeader>

        {/* Live crisp card preview */}
        <div className="flex justify-center py-1">
          <div
            className={cn(
              "relative overflow-hidden rounded-2xl border border-gold/25 bg-background shadow-card transition-all",
              format === "story" ? "aspect-[9/16] w-[210px]" : "aspect-square w-[260px]",
            )}
          >
            <canvas
              ref={canvasRef}
              aria-label={t.share.dialogTitle}
              className={cn(
                "block size-full object-contain transition-opacity duration-200",
                rendering ? "opacity-60" : "opacity-100",
              )}
            />
          </div>
        </div>

        {/* Format & theme controls */}
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-secondary/60 p-1">
            {(["story", "square"] as const).map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={format === f}
                onClick={() => setFormat(f)}
                className={cn(
                  "min-h-10 rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition-colors",
                  format === f
                    ? "bg-gold-gradient text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {f === "story" ? t.share.formatStory : t.share.formatSquare}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-muted-foreground">{t.share.themeLabel}</span>
            <div className="flex items-center gap-2">
              {(["midnight", "velvet", "gold"] as const).map((th) => (
                <button
                  key={th}
                  type="button"
                  aria-label={t.share.themes[th]}
                  aria-pressed={theme === th}
                  title={t.share.themes[th]}
                  onClick={() => setTheme(th)}
                  className={cn(
                    "size-9 rounded-full border-2 transition-transform active:scale-95",
                    THEME_SWATCHES[th],
                    theme === th ? "scale-105 border-gold shadow-glow" : "border-border opacity-80",
                  )}
                />
              ))}
            </div>
          </div>

          {data.kind === "big_three" && data.displayName ? (
            <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl bg-secondary/35 px-3.5 py-2">
              <span className="text-xs font-medium text-foreground">{t.share.showName}</span>
              <Switch checked={showName} onCheckedChange={setShowName} />
            </label>
          ) : null}
        </div>

        {/* Share actions */}
        <div className="space-y-2.5 pt-1">
          <Button
            type="button"
            variant="gold"
            size="xl"
            className="w-full"
            disabled={busy || rendering}
            onClick={() => void handleNativeShare()}
          >
            <Share2 className="size-4" aria-hidden="true" />
            {t.share.shareNow}
          </Button>

          <div className="grid grid-cols-3 gap-2">
            <Button
              type="button"
              variant="soft"
              className="min-h-11 flex-col gap-1 px-2 py-2 text-[11px]"
              disabled={busy || rendering}
              onClick={() => void handleDownload()}
            >
              <Download className="size-4 text-gold" aria-hidden="true" />
              <span className="whitespace-nowrap">{t.share.downloadPng}</span>
            </Button>

            <Button
              asChild
              variant="soft"
              className="min-h-11 flex-col gap-1 px-2 py-2 text-[11px]"
            >
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="size-4 text-gold" aria-hidden="true" />
                <span className="whitespace-nowrap">{t.share.whatsappText}</span>
              </a>
            </Button>

            <Button
              type="button"
              variant="soft"
              className="min-h-11 flex-col gap-1 px-2 py-2 text-[11px]"
              onClick={() => void handleCopy()}
            >
              <Copy className="size-4 text-gold" aria-hidden="true" />
              <span className="whitespace-nowrap">{t.share.copyText}</span>
            </Button>
          </div>

          {!canFileShare ? (
            <p className="pt-1 text-center text-[11px] leading-relaxed text-muted-foreground">
              {t.share.shareFallbackHint}
            </p>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Reusable trigger button that opens the StoryShareSheet lazily on demand.
 */
export function ShareStoryButton({
  data,
  variant = "soft",
  compact = false,
  label,
  className,
}: {
  data: StoryCardData;
  variant?: "soft" | "gold" | "ghost";
  compact?: boolean;
  label?: string;
  className?: string;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  return (
    <>
      {compact ? (
        <Button
          type="button"
          variant={variant}
          size="icon"
          className={cn("min-h-11 min-w-11 rounded-full", className)}
          aria-label={label ?? t.share.button}
          title={label ?? t.share.button}
          onClick={() => setOpen(true)}
        >
          <Share2 className="size-4 text-gold" aria-hidden="true" />
        </Button>
      ) : (
        <Button
          type="button"
          variant={variant}
          className={cn("min-h-11 rounded-full whitespace-nowrap", className)}
          onClick={() => setOpen(true)}
        >
          <Share2 className="size-4" aria-hidden="true" />
          <span>{label ?? t.share.button}</span>
        </Button>
      )}
      {open ? <StoryShareSheet open={open} onOpenChange={setOpen} data={data} /> : null}
    </>
  );
}
