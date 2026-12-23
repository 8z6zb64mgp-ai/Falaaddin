import { Link, useNavigate, useRouter } from "@tanstack/react-router";
import {
  AlertTriangle,
  ChevronLeft,
  FlaskConical,
  Lock,
  PlugZap,
  Sparkles,
  WifiOff,
} from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useApp } from "@/lib/app-context";
import { useI18n } from "@/lib/i18n";
import type { Locale } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Visible TR / EN switch. Also stores the choice in the signed-in user's preferences. */
export function LanguageSwitch({ className }: { className?: string }) {
  const { locale, setLocale, t } = useI18n();
  const { session, prefs, savePrefs } = useApp();
  const choose = (next: Locale) => {
    if (next === locale) return;
    setLocale(next);
    if (session) void savePrefs({ ...prefs, locale: next }).catch(() => undefined);
  };
  return (
    <div
      role="group"
      aria-label={t.common.language}
      className={cn(
        "inline-flex rounded-full border border-border bg-secondary/50 p-0.5 text-xs font-semibold",
        className,
      )}
    >
      {(["tr", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => choose(l)}
          aria-pressed={locale === l}
          className={cn(
            "min-w-10 rounded-full px-3 py-1.5 uppercase tracking-wider transition-colors",
            locale === l
              ? "bg-gold-gradient text-primary-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

/** Standard inner-screen frame: back button, serif title, optional action. */
export function Screen({
  title,
  subtitle,
  action,
  back = true,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  back?: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  const { t } = useI18n();
  return (
    <div className="animate-rise px-5 pb-8 pt-safe">
      <header className="mb-6 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
        {back ? (
          <Button
            variant="soft"
            size="icon"
            className="rounded-full"
            aria-label={t.common.back}
            onClick={() =>
              window.history.length > 1
                ? router.history.back()
                : void router.navigate({ to: "/home" })
            }
          >
            <ChevronLeft />
          </Button>
        ) : (
          <span />
        )}
        <div className="min-w-0">
          <h1 className="truncate text-3xl font-semibold leading-tight">{title}</h1>
          {subtitle ? <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p> : null}
        </div>
        <div className="shrink-0">{action}</div>
      </header>
      <div className="space-y-5">{children}</div>
    </div>
  );
}

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={cn("card-celestial p-5", className)}>{children}</section>;
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-3">
      <h2 className="text-xl font-semibold text-gold-soft">{children}</h2>
      {action}
    </div>
  );
}

/** Marks sample editorial copy so it is never mistaken for a personal calculation. */
export function ExampleBadge({ className }: { className?: string }) {
  const { t } = useI18n();
  return (
    <span
      title={t.common.exampleNote}
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-border bg-secondary/60 px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground",
        className,
      )}
    >
      <FlaskConical className="size-3" aria-hidden="true" />
      {t.common.example}
    </span>
  );
}

/** Honest "this needs a backend integration" state. */
export function IntegrationNotice({
  title,
  body,
  children,
}: {
  title: string;
  body: string;
  children?: ReactNode;
}) {
  const { t } = useI18n();
  return (
    <div
      role="status"
      className="rounded-2xl border border-dashed border-gold/40 bg-secondary/40 p-4"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-accent text-gold">
          <PlugZap className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-gold">
            {t.common.integrationNeeded}
          </p>
          <p className="mt-0.5 font-display text-lg font-semibold leading-snug">{title}</p>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{body}</p>
          {children}
        </div>
      </div>
    </div>
  );
}

export function Disclaimer({ className }: { className?: string }) {
  const { t } = useI18n();
  return (
    <p
      className={cn(
        "flex items-start gap-2 text-xs leading-relaxed text-muted-foreground",
        className,
      )}
    >
      <Sparkles className="mt-0.5 size-3.5 shrink-0 text-gold" aria-hidden="true" />
      <span>{t.common.disclaimer}</span>
    </p>
  );
}

export function PremiumGate({ reason }: { reason: "premium_required" | "daily_limit" }) {
  const { t } = useI18n();
  return (
    <div className="card-celestial flex flex-col items-center gap-3 p-6 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-accent text-gold shadow-glow">
        <Lock className="size-5" aria-hidden="true" />
      </span>
      <p className="text-sm leading-relaxed text-muted-foreground">
        {reason === "premium_required" ? t.common.premiumRequired : t.common.dailyLimit}
      </p>
      <Button asChild variant="gold" size="xl">
        <Link to="/premium">{t.common.seePremium}</Link>
      </Button>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: ReactNode;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-12 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-secondary text-gold">
        {icon}
      </span>
      <p className="font-display text-xl font-semibold">{title}</p>
      {body ? <p className="max-w-xs text-sm text-muted-foreground">{body}</p> : null}
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  const { t } = useI18n();
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 px-6 py-10 text-center"
    >
      <AlertTriangle className="size-7 text-destructive" aria-hidden="true" />
      <p className="font-display text-xl font-semibold">{t.common.errorTitle}</p>
      <p className="max-w-xs text-sm text-muted-foreground">{message ?? t.common.errorGeneric}</p>
      {onRetry ? (
        <Button variant="soft" onClick={onRetry}>
          {t.common.retry}
        </Button>
      ) : null}
    </div>
  );
}

export function LoadingList({ rows = 3 }: { rows?: number }) {
  const { t } = useI18n();
  return (
    <div className="space-y-3" role="status" aria-label={t.common.loading}>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-24 rounded-2xl bg-secondary" />
      ))}
    </div>
  );
}

export function FieldError({ id, children }: { id?: string; children?: string | undefined }) {
  if (!children) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-xs text-destructive">
      {children}
    </p>
  );
}

/** Offline and demo-mode strips shown above every screen. */
export function StatusBanners() {
  const { t } = useI18n();
  const { ready, online, mode, guest, exitDemo } = useApp();
  const navigate = useNavigate();
  if (!ready) return null;
  return (
    <>
      {!online ? (
        <div
          role="status"
          className="flex items-center gap-2 bg-destructive/15 px-5 py-2 text-xs text-foreground"
        >
          <WifiOff className="size-3.5 shrink-0 text-destructive" aria-hidden="true" />
          {t.common.offline}
        </div>
      ) : null}
      {guest ? (
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-gold/30 bg-accent/60 px-5 py-2">
          <p className="flex items-start gap-2 text-[11px] leading-snug text-foreground">
            <FlaskConical className="mt-0.5 size-3.5 shrink-0 text-gold" aria-hidden="true" />
            {t.demo.banner}
          </p>
          <button
            type="button"
            aria-label={t.demo.exit}
            onClick={() => void exitDemo().then(() => navigate({ to: "/auth" }))}
            className="shrink-0 rounded-full bg-gold-gradient px-3 py-1.5 text-[11px] font-semibold text-primary-foreground"
          >
            {t.demo.exitShort}
          </button>
        </div>
      ) : mode === "demo" ? (
        <div className="flex items-center gap-2 border-b border-border bg-secondary/50 px-5 py-2 text-[11px] leading-snug text-muted-foreground">
          <FlaskConical className="size-3.5 shrink-0 text-gold" aria-hidden="true" />
          {t.common.demoBanner}
        </div>
      ) : null}
    </>
  );
}

export function Splash() {
  const { t } = useI18n();
  return (
    <div className="grid min-h-dvh place-items-center" role="status" aria-label={t.common.loading}>
      <svg viewBox="0 0 64 64" className="size-14 animate-twinkle text-gold" aria-hidden="true">
        <path
          d="M32 10l4.4 17.6L54 32l-17.6 4.4L32 54l-4.4-17.6L10 32l17.6-4.4z"
          fill="currentColor"
        />
      </svg>
    </div>
  );
}

export const fieldClass =
  "h-12 rounded-xl border-input bg-secondary/40 px-4 text-base md:text-base";
