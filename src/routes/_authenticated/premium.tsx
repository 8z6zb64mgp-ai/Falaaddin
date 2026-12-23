import { createFileRoute } from "@tanstack/react-router";
import { Crown } from "lucide-react";
import { useState } from "react";
import { IntegrationNotice, Panel, Screen, SectionTitle } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useApp } from "@/lib/app-context";
import { isPremium } from "@/lib/entitlements";
import { pageHead } from "@/lib/head";
import { useI18n } from "@/lib/i18n";
import { iap, type PlanId } from "@/lib/platform";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/premium")({
  head: () =>
    pageHead(
      "Premium",
      "Yıldızım Premium: ücretsiz ve premium özelliklerin karşılaştırması ve üyelik durumu.",
    ),
  component: PremiumPage,
});

function PremiumPage() {
  const { t, formatDate } = useI18n();
  const { entitlement, mode, premiumPreview, setPremiumPreview } = useApp();
  const active = isPremium(entitlement);
  const [plan, setPlan] = useState<PlanId>("yearly");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<"not_configured" | "error" | null>(null);

  const run = async (action: () => ReturnType<typeof iap.purchase>) => {
    setBusy(true);
    setNotice(null);
    try {
      const result = await action();
      // Success is never assumed here: premium turns on only when the server
      // has verified a store receipt and written the entitlement.
      if (result.status === "not_configured") setNotice("not_configured");
      else if (result.status === "error") setNotice("error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title={t.premium.title} subtitle={t.premium.subtitle}>
      <Panel className="flex items-center gap-4">
        <span
          className={cn(
            "grid size-12 shrink-0 place-items-center rounded-full",
            active ? "bg-gold-gradient text-primary-foreground shadow-glow" : "bg-accent text-gold",
          )}
        >
          <Crown className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="font-display text-xl font-semibold">
            {active ? t.premium.statusPremium : t.premium.statusFree}
          </p>
          {active && entitlement.expiresAt ? (
            <p className="text-xs text-muted-foreground">
              {t.premium.expires(formatDate(entitlement.expiresAt))}
            </p>
          ) : null}
          {premiumPreview ? <p className="text-xs text-gold">{t.premium.previewOn}</p> : null}
        </div>
      </Panel>

      <section className="space-y-3">
        <SectionTitle>{t.premium.compare}</SectionTitle>
        <Panel className="p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
                <th scope="col" className="px-5 py-3 text-left font-semibold">
                  <span className="sr-only">{t.premium.compare}</span>
                </th>
                <th scope="col" className="px-2 py-3 text-center font-semibold">
                  {t.common.free}
                </th>
                <th scope="col" className="px-4 py-3 text-center font-semibold text-gold">
                  {t.common.premium}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {t.premium.rows.map((r) => (
                <tr key={r.label}>
                  <th scope="row" className="px-5 py-3 text-left font-medium">
                    {r.label}
                  </th>
                  <td className="px-2 py-3 text-center text-muted-foreground">{r.free}</td>
                  <td className="px-4 py-3 text-center font-semibold text-gold">{r.premium}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </section>

      {!active ? (
        <section className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            {(["monthly", "yearly"] as const).map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={plan === p}
                onClick={() => setPlan(p)}
                className={cn(
                  "card-celestial p-4 text-left transition-colors",
                  plan === p ? "border-gold shadow-glow" : "opacity-80",
                )}
              >
                <span className="block font-display text-xl font-semibold">
                  {p === "monthly" ? t.premium.monthly : t.premium.yearly}
                </span>
                <span className="mt-1 block text-xs text-muted-foreground">
                  {t.premium.priceFromStore}
                </span>
              </button>
            ))}
          </div>
          <Button
            variant="gold"
            size="xl"
            className="w-full"
            disabled={busy}
            onClick={() => run(() => iap.purchase(plan))}
          >
            {busy ? t.common.loading : t.premium.subscribe}
          </Button>
          <Button
            variant="soft"
            size="xl"
            className="w-full"
            disabled={busy}
            onClick={() => run(() => iap.restore())}
          >
            {t.premium.restore}
          </Button>
          {notice === "not_configured" ? (
            <IntegrationNotice
              title={t.premium.notConfiguredTitle}
              body={t.premium.notConfigured}
            />
          ) : null}
          {notice === "error" ? (
            <p role="alert" className="text-sm text-destructive">
              {t.common.errorGeneric}
            </p>
          ) : null}
          <p className="text-xs leading-relaxed text-muted-foreground">{t.premium.storeNote}</p>
        </section>
      ) : null}

      {mode === "demo" ? (
        <Panel className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-dashed">
          <div className="min-w-0">
            <p className="text-sm font-semibold">{t.premium.demoPreview}</p>
            <p className="mt-0.5 text-xs leading-snug text-muted-foreground">
              {t.premium.demoPreviewDesc}
            </p>
          </div>
          <Switch
            checked={premiumPreview}
            onCheckedChange={setPremiumPreview}
            aria-label={t.premium.demoPreview}
          />
        </Panel>
      ) : null}
    </Screen>
  );
}
