import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, FileText, Pencil, Plus, ShieldAlert, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  EmptyState,
  ErrorState,
  LoadingList,
  Panel,
  Screen,
  fieldClass,
} from "@/components/app/ui";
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
import { pageHead } from "@/lib/head";
import { useI18n } from "@/lib/i18n";
import { getServices } from "@/lib/services";
import type { EditorialContent, EditorialType, Locale } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () =>
    pageHead(
      "Yönetim paneli",
      "Editoryal içerik yönetimi: yalnızca yönetici rolüne sahip hesaplar için.",
    ),
  component: AdminPage,
});

const TYPES: readonly EditorialType[] = ["daily", "weekly", "monthly", "sky_event"];

function AdminPage() {
  const { t, locale, formatDate } = useI18n();
  const { roles } = useApp();
  const qc = useQueryClient();
  // UI gate only. The data itself is protected by row-level security that checks
  // the server-side user_roles table, so hiding this screen is not the safeguard.
  const isAdmin = roles.includes("admin") || roles.includes("editor");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [type, setType] = useState<EditorialType>("daily");
  const [contentLocale, setContentLocale] = useState<Locale>(locale);
  const [state, setState] = useState<"draft" | "published">("draft");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const queryKey = ["editorial", contentLocale] as const;
  const content = useQuery({
    queryKey,
    queryFn: async () =>
      (
        await Promise.all(TYPES.map((tp) => getServices().editorial.list(tp, contentLocale)))
      ).flat(),
    enabled: isAdmin,
  });

  const resetForm = () => {
    setEditingId(null);
    setFormOpen(false);
    setType("daily");
    setState("draft");
    setTitle("");
    setBody("");
    setFormError(null);
  };

  const startEdit = (item: EditorialContent) => {
    setEditingId(item.id);
    setType(item.type);
    setContentLocale(item.locale);
    setState(item.state);
    setTitle(item.title);
    setBody(item.body);
    setFormError(null);
    setFormOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const cleanTitle = title.trim();
      const cleanBody = body.trim();
      if (!cleanTitle || !cleanBody) throw new Error("validation");
      const svc = getServices().editorial;
      if (editingId) {
        return svc.update(editingId, {
          type,
          locale: contentLocale,
          title: cleanTitle,
          body: cleanBody,
          state,
        });
      }
      return svc.create({ type, locale: contentLocale, title: cleanTitle, body: cleanBody, state });
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["editorial"] });
      toast.success(t.admin.saved);
      resetForm();
    },
    onError: (err) => {
      if (err instanceof Error && err.message === "validation")
        setFormError(t.admin.validationError);
      else toast.error(t.common.errorGeneric);
    },
  });

  const toggleStateMutation = useMutation({
    mutationFn: async (item: EditorialContent) =>
      getServices().editorial.update(item.id, {
        state: item.state === "published" ? "draft" : "published",
      }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["editorial"] });
      toast.success(t.admin.saved);
    },
    onError: () => toast.error(t.common.errorGeneric),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => getServices().editorial.remove(id),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["editorial"] });
      toast.success(t.admin.deleted);
    },
    onError: () => toast.error(t.common.errorGeneric),
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!title.trim() || !body.trim()) {
      setFormError(t.admin.validationError);
      return;
    }
    saveMutation.mutate();
  };

  if (!isAdmin) {
    return (
      <Screen title={t.admin.title}>
        <EmptyState
          icon={<ShieldAlert className="size-6" aria-hidden="true" />}
          title={t.admin.denied}
          body={t.admin.deniedBody}
          action={
            <Button asChild variant="soft" className="rounded-full">
              <Link to="/home">{t.common.goHome}</Link>
            </Button>
          }
        />
        <p className="text-xs leading-relaxed text-muted-foreground">{t.admin.roleNote}</p>
      </Screen>
    );
  }

  return (
    <Screen
      title={t.admin.title}
      action={
        <Button
          variant="gold"
          size="sm"
          className="rounded-full"
          onClick={() => {
            resetForm();
            setFormOpen(true);
          }}
        >
          <Plus aria-hidden="true" />
          {t.admin.newEntry}
        </Button>
      }
    >
      <Panel className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">{t.admin.contentTitle}</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {t.admin.contentBody}
            </p>
          </div>
          <div
            role="group"
            aria-label={t.admin.localeLabel}
            className="inline-flex rounded-full border border-border bg-secondary/50 p-0.5 text-xs font-semibold"
          >
            {(["tr", "en"] as const).map((l) => (
              <button
                key={l}
                type="button"
                aria-pressed={contentLocale === l}
                onClick={() => setContentLocale(l)}
                className={cn(
                  "min-w-10 rounded-full px-3 py-1.5 uppercase tracking-wider transition-colors",
                  contentLocale === l
                    ? "bg-gold-gradient text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
      </Panel>

      {formOpen ? (
        <Panel>
          <form onSubmit={onSubmit} className="space-y-4">
            <h3 className="font-display text-xl font-semibold text-gold-soft">
              {editingId ? t.admin.editEntry : t.admin.newEntry}
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="admin-type">{t.admin.typeLabel}</Label>
                <select
                  id="admin-type"
                  value={type}
                  onChange={(e) => setType(e.target.value as EditorialType)}
                  className={cn("mt-1.5 w-full", fieldClass)}
                >
                  {TYPES.map((tp) => (
                    <option key={tp} value={tp}>
                      {t.admin.types[tp]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="admin-state">{t.admin.stateLabel}</Label>
                <select
                  id="admin-state"
                  value={state}
                  onChange={(e) => setState(e.target.value as "draft" | "published")}
                  className={cn("mt-1.5 w-full", fieldClass)}
                >
                  <option value="draft">{t.admin.draft}</option>
                  <option value="published">{t.admin.published}</option>
                </select>
              </div>
            </div>

            <div>
              <Label htmlFor="admin-title">{t.admin.titleLabel}</Label>
              <Input
                id="admin-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t.admin.titlePlaceholder}
                maxLength={160}
                className={cn("mt-1.5", fieldClass)}
              />
            </div>

            <div>
              <Label htmlFor="admin-body">{t.admin.bodyLabel}</Label>
              <Textarea
                id="admin-body"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder={t.admin.bodyPlaceholder}
                rows={5}
                maxLength={8000}
                className="mt-1.5 rounded-xl border-input bg-secondary/40 p-3 text-sm"
              />
            </div>

            {formError ? (
              <p role="alert" className="text-xs text-destructive">
                {formError}
              </p>
            ) : null}

            <div className="flex flex-wrap gap-2">
              <Button type="submit" variant="gold" disabled={saveMutation.isPending}>
                <Check aria-hidden="true" />
                {saveMutation.isPending ? t.common.saving : t.admin.save}
              </Button>
              <Button type="button" variant="soft" onClick={resetForm}>
                {t.admin.cancelEdit}
              </Button>
            </div>
          </form>
        </Panel>
      ) : null}

      {content.isPending ? (
        <LoadingList />
      ) : content.isError ? (
        <ErrorState onRetry={() => void content.refetch()} />
      ) : content.data.length === 0 ? (
        <EmptyState
          icon={<FileText className="size-6" aria-hidden="true" />}
          title={t.admin.emptyContent}
        />
      ) : (
        <ul className="space-y-3">
          {content.data.map((c) => (
            <li key={c.id} className="card-celestial space-y-3 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold">
                    {t.admin.types[c.type]} ·{" "}
                    {c.state === "published" ? t.admin.published : t.admin.draft} ·{" "}
                    {c.locale.toUpperCase()}
                  </p>
                  <p className="mt-1 font-display text-lg font-semibold">{c.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{formatDate(c.updatedAt)}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Button
                    variant="soft"
                    size="icon"
                    className="rounded-full"
                    aria-label={t.admin.editEntry}
                    onClick={() => startEdit(c)}
                  >
                    <Pencil className="size-4" aria-hidden="true" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="soft"
                        size="icon"
                        className="rounded-full text-destructive"
                        aria-label={t.common.delete}
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>{t.admin.deleteTitle}</AlertDialogTitle>
                        <AlertDialogDescription>{t.admin.deleteBody}</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>{t.common.cancel}</AlertDialogCancel>
                        <AlertDialogAction onClick={() => deleteMutation.mutate(c.id)}>
                          {t.common.delete}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
              <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                {c.body}
              </p>
              <div>
                <Button
                  variant="soft"
                  size="sm"
                  className="rounded-full"
                  disabled={toggleStateMutation.isPending}
                  onClick={() => toggleStateMutation.mutate(c)}
                >
                  {c.state === "published" ? t.admin.unpublish : t.admin.publish}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs leading-relaxed text-muted-foreground">{t.admin.roleNote}</p>
    </Screen>
  );
}
