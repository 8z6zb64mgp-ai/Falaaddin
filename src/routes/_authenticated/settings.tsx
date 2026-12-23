import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  ChevronRight,
  Crown,
  Download,
  History,
  LogOut,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { PWAInstallButton } from "@/components/app/pwa-install";
import { Disclaimer, LanguageSwitch, Panel, Screen, SectionTitle } from "@/components/app/ui";
import { usePWAInstall } from "@/hooks/use-pwa-install";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useApp } from "@/lib/app-context";
import { calculateNatalChart } from "@/lib/astro/ephemeris";
import { pageHead } from "@/lib/head";
import { useI18n } from "@/lib/i18n";
import { errorCode, getServices } from "@/lib/services";
import type { NotificationPrefs, Preferences } from "@/lib/types";
import { useClearReadings, useReadings } from "@/lib/use-readings";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () =>
    pageHead("Profil ve Ayarlar", "Dil, doğum bilgileri, bildirimler, gizlilik ve hesap ayarları."),
  component: SettingsPage,
});

function Row({
  title,
  desc,
  children,
}: {
  title: string;
  desc?: string | undefined;
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 py-3.5">
      <div className="min-w-0">
        <p className="text-sm font-medium">{title}</p>
        {desc ? <p className="mt-0.5 text-xs leading-snug text-muted-foreground">{desc}</p> : null}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

type NotifToggleKey =
  | "morningMotivation"
  | "dailyHoroscope"
  | "moonEvents"
  | "transitAlerts"
  | "journalReminder"
  | "readingReminders"
  | "productNews";

type NotifTimeKey = "morningMotivationTime" | "dailyHoroscopeTime" | "journalReminderTime";

const NOTIF_ITEMS: readonly {
  key: NotifToggleKey;
  timeKey?: NotifTimeKey;
  defaultTime?: string;
}[] = [
  { key: "morningMotivation", timeKey: "morningMotivationTime", defaultTime: "08:00" },
  { key: "dailyHoroscope", timeKey: "dailyHoroscopeTime", defaultTime: "09:00" },
  { key: "moonEvents" },
  { key: "transitAlerts" },
  { key: "journalReminder", timeKey: "journalReminderTime", defaultTime: "21:30" },
  { key: "readingReminders" },
  { key: "productNews" },
];

function SettingsPage() {
  const { t, pick, formatDate } = useI18n();
  const {
    session,
    profile,
    saveProfile,
    prefs,
    savePrefs,
    premium,
    premiumPreview,
    entitlement,
    roles,
    mode,
    signOut,
    guest,
    exitDemo,
  } = useApp();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const readings = useReadings();
  const clear = useClearReadings();
  const natal = calculateNatalChart(profile);
  const sun = natal?.sun ?? null;
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [browserNotifGranted, setBrowserNotifGranted] = useState(false);
  const { isInstallable, isInstalled, isIOS } = usePWAInstall();

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setBrowserNotifGranted(window.Notification.permission === "granted");
    }
  }, []);

  const deletionKey = ["deletion-request", session?.userId ?? "none"] as const;
  const deletion = useQuery({
    queryKey: deletionKey,
    queryFn: () => getServices().account.getDeletionRequest(session?.userId ?? ""),
    enabled: !!session && !guest,
  });

  const update = (next: Preferences) => {
    savePrefs(next).catch(() => toast.error(t.common.errorGeneric));
  };

  const toggleNotif = (key: NotifToggleKey, value: boolean) => {
    const next: NotificationPrefs = { ...prefs.notifications, [key]: value };
    update({ ...prefs, notifications: next });
  };

  const setNotifTime = (timeKey: NotifTimeKey, value: string) => {
    const next: NotificationPrefs = { ...prefs.notifications, [timeKey]: value };
    update({ ...prefs, notifications: next });
  };

  const toggleAiMemory = (value: boolean) => {
    if (!profile) return;
    saveProfile({ ...profile, aiMemoryEnabled: value }).catch(() =>
      toast.error(t.common.errorGeneric),
    );
  };

  const requestBrowserNotif = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      toast.error(t.settings.notifUnsupported);
      return;
    }
    try {
      const permission = await window.Notification.requestPermission();
      if (permission === "granted") {
        setBrowserNotifGranted(true);
        new window.Notification(t.common.appName, { body: t.settings.notifTestSent });
        toast.success(t.settings.notifTestSent);
      } else {
        setBrowserNotifGranted(false);
        toast.error(t.settings.notifDenied);
      }
    } catch {
      toast.error(t.settings.notifUnsupported);
    }
  };

  const sendTestNotification = () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      toast.error(t.settings.notifUnsupported);
      return;
    }
    if (window.Notification.permission === "granted") {
      new window.Notification(t.common.appName, { body: t.settings.notifTestSent });
      toast.success(t.settings.notifTestSent);
      return;
    }
    if (window.Notification.permission === "denied") {
      toast.error(t.settings.notifDenied);
      return;
    }
    void requestBrowserNotif();
  };

  const exportData = async () => {
    if (!session || exporting) return;
    setExporting(true);
    try {
      const services = getServices();
      const [journalEntries, aiMessages] = await Promise.all([
        services.journal.list(session.userId).catch(() => []),
        services.aiChats.listAllMessages(session.userId).catch(() => []),
      ]);

      const payload = {
        exportedAt: new Date().toISOString(),
        email: session.email,
        profile,
        preferences: prefs,
        readings: readings.data ?? [],
        journalEntries,
        aiChats: aiMessages,
      };
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = "falora-verilerim.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success(t.settings.exportDone);
    } catch {
      toast.error(t.common.errorGeneric);
    } finally {
      setExporting(false);
    }
  };

  const requestDeletion = async () => {
    if (!session || deleting) return;
    setDeleting(true);
    try {
      const services = getServices();
      if (services.mode === "supabase") {
        try {
          await services.account.deleteAccount(session.userId);
          await signOut().catch(() => {});
          toast.success(t.settings.deleteDone);
          qc.clear();
          await navigate({ to: "/" });
          return;
        } catch (err) {
          if (errorCode(err) !== "not_configured") throw err;
        }
      }
      await services.account.requestDeletion(session.userId);
      await qc.invalidateQueries({ queryKey: deletionKey });
    } catch {
      toast.error(t.common.errorGeneric);
    } finally {
      setDeleting(false);
    }
  };

  const leave = async () => {
    try {
      if (guest) await exitDemo();
      else await signOut();
      qc.clear();
      await navigate({ to: guest ? "/auth" : "/" });
    } catch {
      toast.error(t.common.errorGeneric);
    }
  };

  return (
    <Screen title={t.settings.title} back={false}>
      <Panel className="flex items-center gap-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-full bg-accent font-display text-3xl text-gold shadow-glow">
          {sun?.sign.glyph ?? "✦"}
        </span>
        <div className="min-w-0">
          <p className="truncate font-display text-2xl font-semibold">{profile?.displayName}</p>
          <p className="truncate text-xs text-muted-foreground">
            {guest ? t.demo.sampleProfile : session?.email}
          </p>
        </div>
      </Panel>

      <section className="space-y-3">
        <SectionTitle>{t.settings.account}</SectionTitle>
        <Panel className="divide-y divide-border p-0">
          <Row
            title={t.settings.birthData}
            desc={
              profile?.birthDate
                ? `${formatDate(profile.birthDate)}${profile.birthTimeUnknown ? "" : ` · ${profile.birthTime ?? ""}`} · ${profile.birthCity}${sun ? ` · ${pick(sun.sign.name)}` : ""}`
                : t.settings.birthMissing
            }
          >
            <Button asChild variant="soft" size="sm" className="rounded-full">
              <Link to="/birth-profile">{t.settings.edit}</Link>
            </Button>
          </Row>
          <Row title={t.settings.language}>
            <LanguageSwitch />
          </Row>
          <Row
            title={t.settings.subscription}
            desc={
              premiumPreview
                ? t.premium.previewOn
                : premium
                  ? t.settings.planPremium
                  : t.settings.planFree
            }
          >
            <Button asChild variant="soft" size="sm" className="rounded-full">
              <Link to="/premium">
                <Crown aria-hidden="true" />
                {t.settings.manage}
              </Link>
            </Button>
          </Row>
          <Link
            to="/history"
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 py-3.5 text-sm font-medium hover:bg-accent/40"
          >
            <span className="inline-flex items-center gap-2">
              <History className="size-4 text-gold" aria-hidden="true" />
              {t.nav.history}
            </span>
            <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
          </Link>
          {!isInstalled && (isInstallable || isIOS) ? (
            <Row title={t.pwa.rowTitle} desc={t.pwa.rowDesc}>
              <PWAInstallButton />
            </Row>
          ) : null}
          {entitlement.expiresAt && premium && !premiumPreview ? (
            <p className="px-5 py-3 text-xs text-muted-foreground">
              {t.premium.expires(formatDate(entitlement.expiresAt))}
            </p>
          ) : null}
        </Panel>
      </section>

      <section className="space-y-3">
        <SectionTitle>{t.settings.notifications}</SectionTitle>
        <Panel className="divide-y divide-border p-0">
          {NOTIF_ITEMS.map(({ key, timeKey, defaultTime }) => {
            const checked = Boolean(prefs.notifications[key]);
            const timeVal = timeKey ? (prefs.notifications[timeKey] ?? defaultTime ?? "09:00") : "";
            return (
              <div key={key} className="px-5 py-3.5">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
                  <p className="text-sm font-medium">{t.settings.notif[key]}</p>
                  <Switch
                    checked={checked}
                    aria-label={t.settings.notif[key]}
                    onCheckedChange={(v) => toggleNotif(key, v)}
                  />
                </div>
                {timeKey && checked ? (
                  <div className="mt-2.5 flex items-center justify-between gap-3">
                    <label htmlFor={`notif-${timeKey}`} className="text-xs text-muted-foreground">
                      {t.settings.notifTimeLabel}
                    </label>
                    <input
                      id={`notif-${timeKey}`}
                      type="time"
                      value={timeVal}
                      onChange={(e) => setNotifTime(timeKey, e.target.value)}
                      className="rounded-xl border border-border bg-background/70 px-3 py-1.5 text-xs text-foreground outline-none focus:border-gold"
                    />
                  </div>
                ) : null}
              </div>
            );
          })}
          <Row title={t.settings.notifPermission}>
            <Button
              variant="soft"
              size="sm"
              className="rounded-full"
              onClick={browserNotifGranted ? sendTestNotification : requestBrowserNotif}
            >
              <Bell aria-hidden="true" />
              {browserNotifGranted ? t.settings.notifTest : t.settings.notifEnableBrowser}
            </Button>
          </Row>
        </Panel>
        <p className="text-xs text-muted-foreground">{t.settings.notifNote}</p>
      </section>

      <section className="space-y-3">
        <SectionTitle>{t.settings.privacy}</SectionTitle>
        <Panel className="divide-y divide-border p-0">
          <Row title={t.settings.personalization} desc={t.settings.personalizationDesc}>
            <Switch
              checked={prefs.personalization}
              aria-label={t.settings.personalization}
              onCheckedChange={(v) => update({ ...prefs, personalization: v })}
            />
          </Row>
          <Row title={t.settings.aiMemory} desc={t.settings.aiMemoryDesc}>
            <Switch
              checked={profile?.aiMemoryEnabled ?? true}
              aria-label={t.settings.aiMemory}
              disabled={!profile}
              onCheckedChange={toggleAiMemory}
            />
          </Row>
          <Row title={t.settings.analytics} desc={t.settings.analyticsDesc}>
            <Switch
              checked={prefs.analytics}
              aria-label={t.settings.analytics}
              onCheckedChange={(v) => update({ ...prefs, analytics: v })}
            />
          </Row>
          <Row title={t.settings.export}>
            <Button
              variant="soft"
              size="icon"
              className="rounded-full"
              aria-label={t.settings.export}
              disabled={exporting}
              onClick={() => void exportData()}
            >
              <Download />
            </Button>
          </Row>
          <Row title={t.settings.clearHistory}>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="soft"
                  size="icon"
                  className="rounded-full"
                  aria-label={t.settings.clearHistory}
                >
                  <Trash2 />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{t.settings.clearConfirmTitle}</AlertDialogTitle>
                  <AlertDialogDescription>{t.settings.clearConfirmBody}</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{t.common.cancel}</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() =>
                      clear.mutate(undefined, {
                        onSuccess: () => toast.success(t.settings.cleared),
                        onError: () => toast.error(t.common.errorGeneric),
                      })
                    }
                  >
                    {t.common.delete}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </Row>
          <Link
            to="/privacy"
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 py-3.5 text-sm font-medium hover:bg-accent/40"
          >
            {t.settings.privacyPolicy}
            <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
          </Link>
        </Panel>
      </section>

      {roles.includes("admin") || roles.includes("editor") ? (
        <Button asChild variant="soft" size="xl" className="w-full">
          <Link to="/admin">
            <ShieldCheck aria-hidden="true" />
            {t.settings.admin}
          </Link>
        </Button>
      ) : null}

      <section className="space-y-3">
        <Button variant="soft" size="xl" className="w-full" onClick={leave}>
          <LogOut aria-hidden="true" />
          {guest ? t.demo.exit : t.settings.signOut}
        </Button>

        {guest ? null : deletion.data ? (
          <div
            role="status"
            className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm"
          >
            <p>{t.settings.deleteRequested(formatDate(deletion.data.requestedAt))}</p>
            {mode === "demo" ? (
              <p className="mt-1.5 text-xs text-muted-foreground">{t.settings.deleteDemoNote}</p>
            ) : null}
          </div>
        ) : (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" className="w-full text-destructive hover:text-destructive">
                {t.settings.deleteAccount}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t.settings.deleteConfirmTitle}</AlertDialogTitle>
                <AlertDialogDescription>{t.settings.deleteConfirmBody}</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t.common.cancel}</AlertDialogCancel>
                <AlertDialogAction disabled={deleting} onClick={() => void requestDeletion()}>
                  {deleting ? t.settings.deleting : t.settings.deleteConfirm}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </section>

      <div className="space-y-2 pt-2">
        <Disclaimer />
        <p className="text-[11px] text-muted-foreground">
          {mode === "demo" ? t.settings.backendDemo : t.settings.backendSupabase}
        </p>
      </div>
    </Screen>
  );
}
