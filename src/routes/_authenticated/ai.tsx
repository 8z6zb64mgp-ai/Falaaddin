import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageSquare, Plus, RotateCcw, Send, Sparkles, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { NebulaBackdrop, OracleOrb } from "@/components/app/mystic-visuals";
import { Disclaimer, IntegrationNotice, Panel, PremiumGate, Screen } from "@/components/app/ui";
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
import { Textarea } from "@/components/ui/textarea";
import { useApp } from "@/lib/app-context";
import { calculateNatalChart, serializeChartForAi } from "@/lib/astro/ephemeris";
import { checkAccess } from "@/lib/entitlements";
import { pageHead } from "@/lib/head";
import { useI18n } from "@/lib/i18n";
import { createId } from "@/lib/id";
import { getServices } from "@/lib/services";
import type { AiChatMessage } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/ai")({
  head: () =>
    pageHead(
      "FALORA Küre",
      "Gerçek doğum haritan ve güncel transitlerinle mistik küre ve kişisel sohbet alanı.",
    ),
  component: AiChatPage,
});

function splitOracleReply(raw: string): { headline: string; body: string } {
  const clean = raw.trim();
  const byNewline = clean
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (byNewline.length > 1 && (byNewline[0]?.length ?? 999) <= 130) {
    return {
      headline: byNewline[0] ?? clean,
      body: byNewline.slice(1).join("\n\n"),
    };
  }
  const match = clean.match(/^(.{12,125}?[.!?…])(?:\s+([\s\S]+))?$/);
  if (match) {
    return {
      headline: match[1] ?? clean,
      body: (match[2] ?? "").trim(),
    };
  }
  return { headline: clean, body: "" };
}

function AiChatPage() {
  const { t, locale, formatDate } = useI18n();
  const { session, profile, prefs, premium, saveProfile, guest, backendMode } = useApp();
  const needsSignInForLiveAi = guest && backendMode === "supabase";
  const qc = useQueryClient();
  const access = checkAccess("ai_chat", premium);

  const [viewMode, setViewMode] = useState<"oracle" | "chat">("oracle");
  const [threadId, setThreadId] = useState<string>(() => createId());
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [apiMissing, setApiMissing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showThreads, setShowThreads] = useState(false);
  const [oracleReply, setOracleReply] = useState<{ question: string; answer: string } | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const memoryEnabled = profile?.aiMemoryEnabled ?? true;

  const statusQuery = useQuery({
    queryKey: ["ai-status"],
    queryFn: async () => {
      const res = await fetch("/api/ai/status");
      if (!res.ok) return { geminiConfigured: false, supabaseServerVerified: false };
      return (await res.json()) as { geminiConfigured: boolean; supabaseServerVerified: boolean };
    },
    staleTime: 60_000,
  });

  const threadsKey = ["ai-threads", session?.userId ?? "none"] as const;
  const messagesKey = ["ai-messages", session?.userId ?? "none", threadId] as const;

  const threads = useQuery({
    queryKey: threadsKey,
    queryFn: () => getServices().aiChats.listThreads(session?.userId ?? ""),
    enabled: !!session && access.allowed,
  });

  const messages = useQuery({
    queryKey: messagesKey,
    queryFn: () => getServices().aiChats.listMessages(session?.userId ?? "", threadId),
    enabled: !!session && access.allowed,
  });

  const natal = useMemo(
    () => (prefs.personalization ? calculateNatalChart(profile) : null),
    [profile, prefs.personalization],
  );
  const chartContext = useMemo(
    () => (natal ? serializeChartForAi(natal, locale) : undefined),
    [natal, locale],
  );

  useEffect(() => {
    if (viewMode === "chat") {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages.data?.length, sending, viewMode]);

  const toggleMemory = async (checked: boolean) => {
    if (!profile) return;
    try {
      await saveProfile({ ...profile, aiMemoryEnabled: checked });
    } catch {
      toast.error(t.common.errorGeneric);
    }
  };

  const sendMessage = async (textRaw: string) => {
    const clean = textRaw.trim();
    if (!clean || !session || sending || !access.allowed) return;
    setSending(true);
    setErrorMsg(null);
    setApiMissing(false);
    setInput("");

    const services = getServices();
    const historyPayload = memoryEnabled
      ? (messages.data ?? [])
          .slice(-12)
          .map((m: AiChatMessage) => ({ role: m.role, content: m.content }))
      : [];

    try {
      const token = await services.auth.getAccessToken();
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers,
        body: JSON.stringify({
          message: clean,
          locale,
          userName: profile?.displayName?.trim() || undefined,
          chartContext,
          memoryEnabled,
          history: historyPayload,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        reply?: string;
        code?: string;
        error?: string;
      };

      if (!res.ok) {
        if (res.status === 503 && data.code === "api_key_missing") {
          setApiMissing(true);
          setInput(clean);
          return;
        }
        if (res.status === 401) {
          setErrorMsg(guest ? t.common.guestAiRequiredBody : t.common.signInRequired);
          setInput(clean);
          return;
        }
        if (res.status === 403 && data.code === "premium_required") {
          setErrorMsg(t.common.premiumRequired);
          setInput(clean);
          return;
        }
        setErrorMsg(data.code === "rate_limited" ? t.common.rateLimited : t.common.errorGeneric);
        setInput(clean);
        return;
      }

      if (!data.reply) {
        setErrorMsg(t.common.errorGeneric);
        setInput(clean);
        return;
      }

      setOracleReply({ question: clean, answer: data.reply });
      try {
        await services.aiChats.appendMessage(session.userId, threadId, "user", clean);
        await services.aiChats.appendMessage(session.userId, threadId, "assistant", data.reply);
        await qc.invalidateQueries({ queryKey: messagesKey });
        await qc.invalidateQueries({ queryKey: threadsKey });
      } catch {
        toast.error(t.common.errorGeneric);
      }
    } catch {
      setErrorMsg(t.common.offline);
      setInput(clean);
    } finally {
      setSending(false);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const startNewChat = () => {
    setThreadId(createId());
    setOracleReply(null);
    setErrorMsg(null);
    setApiMissing(false);
    setShowThreads(false);
  };

  const removeThread = async (id: string) => {
    if (!session) return;
    try {
      await getServices().aiChats.removeThread(session.userId, id);
      await qc.invalidateQueries({ queryKey: threadsKey });
      if (id === threadId) startNewChat();
    } catch {
      toast.error(t.common.errorGeneric);
    }
  };

  const clearAll = async () => {
    if (!session) return;
    try {
      await getServices().aiChats.clearAll(session.userId);
      await qc.invalidateQueries({ queryKey: threadsKey });
      await qc.invalidateQueries({ queryKey: messagesKey });
      startNewChat();
    } catch {
      toast.error(t.common.errorGeneric);
    }
  };

  const showKeyBanner = apiMissing || statusQuery.data?.geminiConfigured === false;
  const parsedOracle = oracleReply ? splitOracleReply(oracleReply.answer) : null;

  return (
    <Screen
      title={t.ai.oracleTitle}
      subtitle={t.ai.subtitle}
      action={
        access.allowed ? (
          <Button
            variant="soft"
            size="sm"
            className="min-h-10 rounded-full whitespace-nowrap"
            onClick={() => setShowThreads((v) => !v)}
          >
            {showThreads ? t.common.back : t.ai.historyTitle}
          </Button>
        ) : undefined
      }
    >
      {!access.allowed ? (
        <>
          <div className="relative overflow-hidden rounded-3xl border border-gold/25 p-6 text-center shadow-card">
            <NebulaBackdrop />
            <div className="relative z-10 flex flex-col items-center gap-4 py-6">
              <OracleOrb size="lg" />
              <div className="space-y-2">
                <h2 className="font-display text-3xl font-semibold text-gold-soft">
                  {t.ai.oracleInvite}
                </h2>
                <p className="mx-auto max-w-xs text-sm leading-relaxed text-foreground/80">
                  {t.ai.oracleHint}
                </p>
              </div>
              <p className="flex items-center gap-1.5 text-xs font-medium text-gold">
                <Sparkles className="size-3.5 shrink-0" aria-hidden="true" />
                {natal ? t.ai.groundedBadge : t.ai.noChartNote}
              </p>
            </div>
          </div>
          <PremiumGate reason={access.reason} />
          <Disclaimer />
        </>
      ) : (
        <>
          {/* Mode segmented switch: Küre vs Sohbet */}
          {!showThreads ? (
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-secondary/55 p-1">
              {(["oracle", "chat"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={viewMode === m}
                  onClick={() => setViewMode(m)}
                  className={cn(
                    "min-h-10 rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition-colors",
                    viewMode === m
                      ? "bg-gold-gradient text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {m === "oracle" ? t.ai.modeOracle : t.ai.modeChat}
                </button>
              ))}
            </div>
          ) : null}

          {needsSignInForLiveAi ? (
            <Panel className="space-y-3 border-gold/40 bg-accent/25">
              <p className="text-sm leading-relaxed text-foreground/85">
                {t.common.guestAiRequiredBody}
              </p>
              <Button asChild variant="gold" size="sm" className="rounded-full">
                <Link to="/auth">{t.common.signInCta}</Link>
              </Button>
            </Panel>
          ) : null}

          {showKeyBanner ? (
            <IntegrationNotice title={t.ai.keyMissingTitle} body={t.ai.keyMissingBody} />
          ) : null}

          {showThreads ? (
            <Panel className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-semibold">{t.ai.historyTitle}</h2>
                <div className="flex items-center gap-2">
                  <Button variant="gold" size="sm" className="rounded-full" onClick={startNewChat}>
                    <Plus className="size-3.5" aria-hidden="true" />
                    {t.ai.newChat}
                  </Button>
                  {(threads.data?.length ?? 0) > 0 ? (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>{t.ai.clearAllTitle}</AlertDialogTitle>
                          <AlertDialogDescription>{t.ai.clearAllBody}</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>{t.common.cancel}</AlertDialogCancel>
                          <AlertDialogAction onClick={() => void clearAll()}>
                            {t.common.delete}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  ) : null}
                </div>
              </div>
              {(threads.data?.length ?? 0) === 0 ? (
                <p className="text-sm text-muted-foreground">{t.ai.emptyHistory}</p>
              ) : (
                <ul className="divide-y divide-border">
                  {(threads.data ?? []).map((th) => (
                    <li
                      key={th.threadId}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setThreadId(th.threadId);
                          setOracleReply(null);
                          setShowThreads(false);
                          setViewMode("chat");
                        }}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate text-sm font-medium">{th.title || t.ai.newChat}</p>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {formatDate(th.lastMessageAt, {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}{" "}
                          · {th.messageCount}
                        </p>
                      </button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-9 shrink-0 text-destructive hover:text-destructive"
                        aria-label={t.ai.deleteThread}
                        onClick={() => void removeThread(th.threadId)}
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          ) : viewMode === "oracle" ? (
            /* Mystical Swirling Nebula Oracle Reveal Sanctuary */
            <div className="relative overflow-hidden rounded-3xl border border-gold/30 p-5 shadow-card">
              <NebulaBackdrop active={sending || !!oracleReply} />

              <div className="relative z-10 flex min-h-[26rem] flex-col justify-between gap-5">
                {parsedOracle && oracleReply && !sending ? (
                  <div className="animate-rise flex flex-1 flex-col justify-between rounded-2xl border border-gold/25 bg-[#120b20]/65 p-5 backdrop-blur-md">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-semibold tracking-[0.16em] text-gold-soft/90">
                          {t.ai.oracleAnswerKicker}
                        </p>
                        <OracleOrb size="sm" />
                      </div>

                      <h2 className="font-display text-3xl font-semibold leading-tight text-foreground sm:text-[2.15rem]">
                        {parsedOracle.headline}
                      </h2>

                      {parsedOracle.body ? (
                        <p className="whitespace-pre-line text-[15px] leading-relaxed text-foreground/90">
                          {parsedOracle.body}
                        </p>
                      ) : null}

                      <p className="pt-1 text-xs leading-relaxed text-muted-foreground">
                        {t.ai.oracleReflectionNote}
                      </p>
                    </div>

                    <div className="mt-6 space-y-2.5">
                      <button
                        type="button"
                        onClick={() => setOracleReply(null)}
                        className="flex min-h-12 w-full items-center justify-between rounded-2xl border border-gold/40 bg-background/35 px-4 text-sm font-medium text-foreground transition-colors hover:border-gold/75 hover:bg-background/55"
                      >
                        <span>{t.ai.oracleAskAnother}</span>
                        <RotateCcw className="size-4 text-gold" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setViewMode("chat")}
                        className="flex min-h-10 w-full items-center justify-center gap-1.5 text-xs font-medium text-gold-soft transition-opacity hover:opacity-100 opacity-85"
                      >
                        <MessageSquare className="size-3.5" aria-hidden="true" />
                        {t.ai.oracleSeeThread}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-1 flex-col justify-between gap-5">
                    <div className="flex flex-col items-center gap-3 pt-3 text-center">
                      <OracleOrb size="lg" thinking={sending} />
                      {sending ? (
                        <div className="space-y-1.5 pt-2">
                          <h2 className="font-display text-2xl font-semibold text-gold-soft">
                            {t.ai.oracleListening}
                          </h2>
                          <p className="text-xs text-muted-foreground">{t.ai.thinking}</p>
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          <h2 className="font-display text-3xl font-semibold leading-tight text-foreground">
                            {t.ai.oracleInvite}
                          </h2>
                          <p className="mx-auto max-w-xs text-xs leading-relaxed text-foreground/75">
                            {t.ai.oracleHint}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="space-y-3 rounded-2xl border border-gold/20 bg-[#120b20]/60 p-4 backdrop-blur-md">
                      <form onSubmit={onSubmit} className="space-y-3">
                        <Textarea
                          value={input}
                          onChange={(e) => setInput(e.target.value)}
                          maxLength={2000}
                          rows={3}
                          placeholder={t.ai.placeholder}
                          disabled={sending}
                          className="rounded-xl border-gold/25 bg-background/45 p-3 text-base leading-relaxed text-foreground placeholder:text-muted-foreground/80 md:text-base"
                        />

                        {errorMsg ? (
                          <p role="alert" className="text-xs text-destructive">
                            {errorMsg}
                          </p>
                        ) : null}

                        <Button
                          type="submit"
                          variant="gold"
                          size="xl"
                          className="w-full rounded-full"
                          disabled={sending || !input.trim()}
                        >
                          <Sparkles className="size-4" aria-hidden="true" />
                          {sending ? t.ai.oracleListening : t.ai.oracleAsk}
                        </Button>
                      </form>

                      {!sending ? (
                        <div className="space-y-1.5 pt-1">
                          <p className="text-[11px] font-medium text-gold-soft/80">
                            {t.ai.suggestionsTitle}
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {t.ai.suggestions.slice(0, 3).map((s) => (
                              <button
                                key={s}
                                type="button"
                                onClick={() => setInput(s)}
                                className="rounded-lg border border-gold/20 bg-background/35 px-2.5 py-1.5 text-left text-[11px] leading-snug text-foreground/85 transition-colors hover:border-gold/55 hover:bg-accent/40"
                              >
                                {s}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </div>
                )}

                <p className="text-center text-[11px] text-foreground/65">
                  {natal ? t.ai.groundedBadge : t.ai.noChartNote}
                </p>
              </div>
            </div>
          ) : (
            /* Full Multi-Turn Sanctuary Chat View */
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>{natal ? t.ai.groundedBadge : t.ai.noChartNote}</span>
                <button
                  type="button"
                  onClick={startNewChat}
                  className="flex items-center gap-1 text-gold hover:underline"
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  {t.ai.newChat}
                </button>
              </div>

              {(messages.data?.length ?? 0) === 0 ? (
                <Panel className="space-y-3">
                  <div className="flex items-center gap-3">
                    <OracleOrb size="sm" />
                    <p className="text-xs font-medium text-gold">{t.ai.suggestionsTitle}</p>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {t.ai.suggestions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setInput(s)}
                        className="rounded-xl border border-border bg-secondary/40 px-3.5 py-2.5 text-left text-sm transition-colors hover:border-gold/50 hover:bg-accent/50"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </Panel>
              ) : (
                <div className="space-y-4" aria-live="polite">
                  {(messages.data ?? []).map((m) =>
                    m.role === "user" ? (
                      <div
                        key={m.id}
                        className="ml-8 rounded-2xl rounded-br-sm border border-gold/30 bg-secondary/75 px-4 py-3 text-sm leading-relaxed text-foreground"
                      >
                        <p className="whitespace-pre-line">{m.content}</p>
                      </div>
                    ) : (
                      <div key={m.id} className="space-y-1.5 pr-4">
                        <div className="flex items-center gap-2">
                          <OracleOrb size="sm" />
                          <span className="text-xs font-semibold text-gold-soft">
                            {t.ai.assistantName}
                          </span>
                        </div>
                        <div className="pl-10 text-sm leading-relaxed text-foreground/92">
                          <p className="whitespace-pre-line">{m.content}</p>
                        </div>
                      </div>
                    ),
                  )}
                  {sending ? (
                    <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <OracleOrb size="sm" thinking />
                      <span>{t.ai.thinking}</span>
                    </div>
                  ) : null}
                  <div ref={endRef} />
                </div>
              )}

              {errorMsg ? (
                <p
                  role="alert"
                  className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive"
                >
                  {errorMsg}
                </p>
              ) : null}

              <form onSubmit={onSubmit} className="space-y-2.5">
                <Textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  maxLength={2000}
                  rows={3}
                  placeholder={t.ai.placeholder}
                  className="rounded-2xl border-input bg-secondary/40 p-3.5 text-base leading-relaxed md:text-base"
                />
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[11px] leading-snug text-muted-foreground">
                    {t.ai.disclaimerShort}
                  </p>
                  <Button
                    type="submit"
                    variant="gold"
                    className="shrink-0 rounded-full"
                    disabled={sending || !input.trim()}
                  >
                    <Send className="size-4" aria-hidden="true" />
                    {t.ai.send}
                  </Button>
                </div>
              </form>
            </div>
          )}

          <Panel className="flex items-center justify-between gap-4 py-3.5">
            <div className="min-w-0">
              <p className="text-sm font-medium">{t.ai.memoryLabel}</p>
              <p className="text-xs text-muted-foreground">{t.ai.memoryDesc}</p>
            </div>
            <Switch
              checked={memoryEnabled}
              onCheckedChange={toggleMemory}
              aria-label={t.ai.memoryLabel}
            />
          </Panel>
        </>
      )}
    </Screen>
  );
}
