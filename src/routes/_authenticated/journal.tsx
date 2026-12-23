import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Trash2 } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { EmptyState, Panel, PremiumGate, Screen, SectionTitle } from "@/components/app/ui";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useApp } from "@/lib/app-context";
import { checkAccess } from "@/lib/entitlements";
import { pageHead } from "@/lib/head";
import { useI18n } from "@/lib/i18n";
import { getServices } from "@/lib/services";
import type { JournalEntry, MoodId } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/journal")({
  head: () => pageHead("Günlük ve Ruh Hali", "Günlük notlarını ve duygu değişimlerini takip et."),
  component: JournalPage,
});

const MOODS: readonly MoodId[] = ["radiant", "calm", "neutral", "reflective", "anxious", "low"];
const MOOD_SCORE: Record<MoodId, number> = {
  radiant: 5,
  calm: 4,
  neutral: 3,
  reflective: 3,
  anxious: 2,
  low: 1,
};

function localDateIso(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function summarize(
  entries: JournalEntry[],
  days: number,
): { count: number; avgEnergy: string; topMood: MoodId | null } {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  const cutoffIso = localDateIso(cutoff);
  const subset = entries.filter((e) => e.entryDate >= cutoffIso);
  if (subset.length === 0) return { count: 0, avgEnergy: "—", topMood: null };
  const avg = subset.reduce((s, e) => s + e.energy, 0) / subset.length;
  const counts = new Map<MoodId, number>();
  for (const e of subset) counts.set(e.mood, (counts.get(e.mood) ?? 0) + 1);
  const topMood = Array.from(counts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  return { count: subset.length, avgEnergy: avg.toFixed(1), topMood };
}

function JournalPage() {
  const { t, formatDate } = useI18n();
  const { session, premium } = useApp();
  const reportsAccess = checkAccess("journal_reports", premium);
  const qc = useQueryClient();
  const queryKey = ["journal", session?.userId ?? "none"] as const;

  const entriesQuery = useQuery({
    queryKey,
    queryFn: () => getServices().journal.list(session?.userId ?? ""),
    enabled: !!session,
  });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [entryDate, setEntryDate] = useState<string>(() => localDateIso());
  const [mood, setMood] = useState<MoodId>("calm");
  const [energy, setEnergy] = useState<number>(3);
  const [note, setNote] = useState("");
  const [tagsRaw, setTagsRaw] = useState("");
  const [range, setRange] = useState<7 | 30>(7);

  const resetForm = () => {
    setEditingId(null);
    setEntryDate(localDateIso());
    setMood("calm");
    setEnergy(3);
    setNote("");
    setTagsRaw("");
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!session) throw new Error("No session");
      const tags = tagsRaw
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean)
        .slice(0, 8);
      if (editingId) {
        return getServices().journal.update(session.userId, editingId, {
          entryDate,
          mood,
          energy,
          note: note.trim(),
          tags,
        });
      }
      return getServices().journal.create({
        userId: session.userId,
        entryDate,
        mood,
        energy,
        note: note.trim(),
        tags,
      });
    },
    onSuccess: async () => {
      toast.success(editingId ? t.journal.updated : t.journal.saved);
      resetForm();
      await qc.invalidateQueries({ queryKey });
    },
    onError: () => toast.error(t.common.errorGeneric),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => getServices().journal.remove(session?.userId ?? "", id),
    onSuccess: async (_data, deletedId) => {
      if (editingId === deletedId) resetForm();
      toast.success(t.journal.deleted);
      await qc.invalidateQueries({ queryKey });
    },
    onError: () => toast.error(t.common.errorGeneric),
  });

  const startEdit = (entry: JournalEntry) => {
    setEditingId(entry.id);
    setEntryDate(entry.entryDate);
    setMood(entry.mood);
    setEnergy(entry.energy);
    setNote(entry.note);
    setTagsRaw(entry.tags.join(", "));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (saveMutation.isPending) return;
    const todayIso = localDateIso();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(entryDate) || entryDate > todayIso) {
      setEntryDate(todayIso);
      toast.error(t.birth.dateFuture);
      return;
    }
    saveMutation.mutate();
  };

  const entries = useMemo(() => entriesQuery.data ?? [], [entriesQuery.data]);
  const weekly = useMemo(() => summarize(entries, 7), [entries]);
  const monthly = useMemo(() => summarize(entries, 30), [entries]);

  const chartData = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - range);
    const cutoffIso = localDateIso(cutoff);
    const byDate = new Map<string, { moodSum: number; energySum: number; count: number }>();
    for (const e of entries) {
      if (e.entryDate < cutoffIso) continue;
      const cur = byDate.get(e.entryDate) ?? { moodSum: 0, energySum: 0, count: 0 };
      cur.moodSum += MOOD_SCORE[e.mood];
      cur.energySum += e.energy;
      cur.count += 1;
      byDate.set(e.entryDate, cur);
    }
    return Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([entryDate, agg]) => ({
        date: entryDate.slice(5),
        moodScore: Math.round((agg.moodSum / agg.count) * 10) / 10,
        energy: Math.round((agg.energySum / agg.count) * 10) / 10,
      }));
  }, [entries, range]);

  return (
    <Screen title={t.journal.title} subtitle={t.journal.subtitle}>
      <Panel>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl font-semibold text-gold-soft">
              {editingId ? t.journal.editEntry : t.journal.newEntry}
            </h2>
            {editingId ? (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                {t.journal.cancelEdit}
              </button>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="entry-date" className="text-xs">
                {t.journal.dateLabel}
              </Label>
              <Input
                id="entry-date"
                type="date"
                value={entryDate}
                max={localDateIso()}
                onChange={(e) => setEntryDate(e.target.value)}
                className="mt-1.5 h-10 rounded-xl bg-secondary/40 text-sm tabular-nums"
              />
            </div>
            <div>
              <Label className="text-xs">
                {t.journal.energyLabel}: <span className="text-gold tabular-nums">{energy}/5</span>
              </Label>
              <div className="mt-1.5 flex gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={energy === n}
                    onClick={() => setEnergy(n)}
                    className={cn(
                      "h-10 flex-1 rounded-xl border text-sm font-medium tabular-nums transition-colors",
                      energy === n
                        ? "border-transparent bg-gold-gradient text-primary-foreground"
                        : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-xs">{t.journal.moodLabel}</Label>
            <div className="grid grid-cols-3 gap-2">
              {MOODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={mood === m}
                  onClick={() => setMood(m)}
                  className={cn(
                    "min-h-10 rounded-xl border px-2 py-2 text-xs font-medium transition-colors",
                    mood === m
                      ? "border-transparent bg-gold-gradient text-primary-foreground"
                      : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t.journal.moods[m]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <Label htmlFor="journal-note" className="text-xs">
              {t.journal.noteLabel}
            </Label>
            <Textarea
              id="journal-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={4}
              maxLength={4000}
              placeholder={t.journal.notePlaceholder}
              className="mt-1.5 rounded-xl bg-secondary/40 p-3 text-base leading-relaxed md:text-base"
            />
          </div>

          <div>
            <Label htmlFor="journal-tags" className="text-xs">
              {t.journal.tagsLabel}
            </Label>
            <Input
              id="journal-tags"
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
              placeholder={t.journal.tagsPlaceholder}
              className="mt-1.5 h-10 rounded-xl bg-secondary/40 text-sm"
            />
          </div>

          <Button
            type="submit"
            variant="gold"
            size="xl"
            className="w-full"
            disabled={saveMutation.isPending}
          >
            {editingId ? t.journal.updateEntry : t.journal.saveEntry}
          </Button>
        </form>
      </Panel>

      {/* Weekly & Monthly summaries (Premium-gated per entitlements.ts) */}
      <section className="space-y-3">
        <SectionTitle>{t.journal.summaryTitle}</SectionTitle>
        {!reportsAccess.allowed ? (
          <PremiumGate reason={reportsAccess.reason} />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Panel className="space-y-1.5">
                <p className="text-xs font-medium text-gold">{t.journal.weeklySummary}</p>
                <p className="font-display text-2xl font-semibold tabular-nums">
                  {t.journal.entriesCount(weekly.count)}
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {t.journal.avgEnergy(weekly.avgEnergy)}
                </p>
                {weekly.topMood ? (
                  <p className="text-xs text-foreground/85">
                    {t.journal.topMood(t.journal.moods[weekly.topMood])}
                  </p>
                ) : null}
              </Panel>
              <Panel className="space-y-1.5">
                <p className="text-xs font-medium text-gold">{t.journal.monthlySummary}</p>
                <p className="font-display text-2xl font-semibold tabular-nums">
                  {t.journal.entriesCount(monthly.count)}
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {t.journal.avgEnergy(monthly.avgEnergy)}
                </p>
                {monthly.topMood ? (
                  <p className="text-xs text-foreground/85">
                    {t.journal.topMood(t.journal.moods[monthly.topMood])}
                  </p>
                ) : null}
              </Panel>
            </div>

            <div className="space-y-3 pt-2">
              <SectionTitle
                action={
                  <div className="flex rounded-lg bg-secondary/60 p-0.5 text-xs">
                    {([7, 30] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setRange(r)}
                        className={cn(
                          "rounded-md px-2.5 py-1 font-medium transition-colors",
                          range === r
                            ? "bg-gold-gradient text-primary-foreground"
                            : "text-muted-foreground",
                        )}
                      >
                        {r === 7 ? t.journal.range7 : t.journal.range30}
                      </button>
                    ))}
                  </div>
                }
              >
                {t.journal.trendTitle}
              </SectionTitle>
              <Panel className="p-4">
                {chartData.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    {t.journal.noChartData}
                  </p>
                ) : (
                  <div className="h-48 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={chartData}
                        margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient id="moodGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="oklch(0.8 0.105 85)" stopOpacity={0.45} />
                            <stop offset="100%" stopColor="oklch(0.8 0.105 85)" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.8 0.105 85 / 12%)" />
                        <XAxis dataKey="date" stroke="oklch(0.76 0.03 300)" fontSize={11} />
                        <YAxis
                          domain={[1, 5]}
                          ticks={[1, 2, 3, 4, 5]}
                          stroke="oklch(0.76 0.03 300)"
                          fontSize={11}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "oklch(0.18 0.04 295)",
                            border: "1px solid oklch(0.8 0.105 85 / 30%)",
                            borderRadius: "12px",
                            fontSize: "12px",
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="moodScore"
                          name={t.journal.moodLabel}
                          stroke="oklch(0.8 0.105 85)"
                          fill="url(#moodGrad)"
                          strokeWidth={2}
                        />
                        <Area
                          type="monotone"
                          dataKey="energy"
                          name={t.journal.energyLabel}
                          stroke="oklch(0.68 0.14 300)"
                          fill="none"
                          strokeWidth={1.6}
                          strokeDasharray="4 3"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </Panel>
            </div>
          </>
        )}
      </section>

      {/* Entries History */}
      <section className="space-y-3">
        <SectionTitle>{t.journal.listTitle}</SectionTitle>
        {entries.length === 0 ? (
          <EmptyState
            icon={<Pencil className="size-6" aria-hidden="true" />}
            title={t.journal.empty}
            body={t.journal.emptyBody}
          />
        ) : (
          <div className="space-y-3">
            {entries.map((entry) => (
              <Panel key={entry.id} className="space-y-2.5 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-gold tabular-nums">
                      {formatDate(entry.entryDate, {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}{" "}
                      · {t.journal.moods[entry.mood]} · {entry.energy}/5
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      aria-label={t.common.edit}
                      onClick={() => startEdit(entry)}
                    >
                      <Pencil className="size-3.5" aria-hidden="true" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8 text-destructive hover:text-destructive"
                          aria-label={t.common.delete}
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>{t.journal.deleteConfirmTitle}</AlertDialogTitle>
                          <AlertDialogDescription>
                            {t.journal.deleteConfirmBody}
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>{t.common.cancel}</AlertDialogCancel>
                          <AlertDialogAction onClick={() => deleteMutation.mutate(entry.id)}>
                            {t.common.delete}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
                {entry.note ? (
                  <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                    {entry.note}
                  </p>
                ) : null}
                {entry.tags.length > 0 ? (
                  <p className="text-xs text-muted-foreground">{entry.tags.join(" · ")}</p>
                ) : null}
              </Panel>
            ))}
          </div>
        )}
      </section>
    </Screen>
  );
}
