import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { EmptyState, ErrorState, LoadingList, Screen } from "@/components/app/ui";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/head";
import { useI18n } from "@/lib/i18n";
import type { ReadingType } from "@/lib/types";
import { useDeleteReading, useReadings } from "@/lib/use-readings";
import { cn } from "@/lib/utils";

const TYPES: readonly ReadingType[] = ["tarot", "dream", "coffee", "compatibility"];

export const Route = createFileRoute("/_authenticated/history")({
  validateSearch: (search: Record<string, unknown>): { type?: ReadingType } => {
    const type = TYPES.find((x) => x === search["type"]);
    return type ? { type } : {};
  },
  head: () => pageHead("Geçmiş", "Kaydedilen tarot, rüya, kahve ve uyum yorumların."),
  component: HistoryPage,
});

function HistoryPage() {
  const { t, formatDate } = useI18n();
  const { type } = Route.useSearch();
  const readings = useReadings();
  const remove = useDeleteReading();
  const chip = "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors";
  const on = "border-transparent bg-gold-gradient text-primary-foreground";
  const off = "border-border bg-secondary/50 text-muted-foreground";

  const items = (readings.data ?? []).filter((r) => !type || r.type === type);

  return (
    <Screen title={t.history.title} back={false}>
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
        <Link to="/history" replace className={cn(chip, !type ? on : off)}>
          {t.history.all}
        </Link>
        {TYPES.map((x) => (
          <Link
            key={x}
            to="/history"
            search={{ type: x }}
            replace
            className={cn(chip, type === x ? on : off)}
          >
            {t.history.types[x]}
          </Link>
        ))}
      </div>

      {readings.isPending ? (
        <LoadingList />
      ) : readings.isError ? (
        <ErrorState message={t.history.loadError} onRetry={() => void readings.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="size-6" aria-hidden="true" />}
          title={t.history.empty}
          body={t.history.emptyBody}
          action={
            <Button asChild variant="gold" className="rounded-full">
              <Link to="/tarot">{t.history.emptyCta}</Link>
            </Button>
          }
        />
      ) : (
        <Accordion type="single" collapsible className="space-y-3">
          {items.map((r) => (
            <AccordionItem key={r.id} value={r.id} className="card-celestial border px-5">
              <AccordionTrigger className="gap-3 py-4 text-left hover:no-underline">
                <span className="min-w-0">
                  <span className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-gold">
                    {t.history.types[r.type]} ·{" "}
                    {formatDate(r.createdAt, {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                  <span className="mt-0.5 block truncate font-display text-lg font-semibold">
                    {r.title}
                  </span>
                </span>
              </AccordionTrigger>
              <AccordionContent>
                {r.type === "dream" && typeof r.input["text"] === "string" ? (
                  <p className="mb-3 whitespace-pre-line border-l-2 border-gold/40 pl-3 text-sm italic text-muted-foreground">
                    {r.input["text"]}
                  </p>
                ) : null}
                <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                  {r.resultText}
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-3 text-destructive hover:text-destructive"
                  disabled={remove.isPending}
                  onClick={() =>
                    remove.mutate(r.id, {
                      onSuccess: () => toast.success(t.history.deleted),
                      onError: () => toast.error(t.common.errorGeneric),
                    })
                  }
                >
                  <Trash2 aria-hidden="true" />
                  {t.history.deleteLabel}
                </Button>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}
    </Screen>
  );
}
