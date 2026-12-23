// On-device demo adapter. No account is created anywhere and nothing is sent to
// a server unless the user explicitly invokes an AI analysis endpoint.

import {
  DEFAULT_PREFERENCES,
  NO_ENTITLEMENT,
  type AiChatMessage,
  type AiThreadSummary,
  type DeletionRequest,
  type EditorialContent,
  type JournalEntry,
  type Locale,
  type Preferences,
  type Profile,
  type Reading,
  type Session,
} from "@/lib/types";
import { createId } from "@/lib/id";
import { ServiceError, type CoffeeAnalysisResult, type Services } from "./types";

const PREFIX = "falora.demo.";

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    throw new ServiceError("unknown", "Device storage is unavailable");
  }
}

function remove(key: string): void {
  try {
    window.localStorage.removeItem(PREFIX + key);
  } catch {
    // ignore
  }
}

function demoUserId(email: string): string {
  let h = 0;
  for (const ch of email.trim().toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `demo-${h.toString(16)}`;
}

function buildThreadSummaries(messages: AiChatMessage[]): AiThreadSummary[] {
  const byThread = new Map<string, AiChatMessage[]>();
  for (const m of messages) {
    const list = byThread.get(m.threadId) ?? [];
    list.push(m);
    byThread.set(m.threadId, list);
  }
  return Array.from(byThread.entries())
    .map(([threadId, list]) => {
      const sorted = [...list].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      const firstUser = sorted.find((m) => m.role === "user");
      const last = sorted[sorted.length - 1];
      return {
        threadId,
        title: (firstUser?.content ?? sorted[0]?.content ?? "").slice(0, 60),
        lastMessageAt: last?.createdAt ?? new Date().toISOString(),
        messageCount: sorted.length,
      };
    })
    .sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt));
}

async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const idx = result.indexOf(",");
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(new ServiceError("unknown", "Could not read image"));
    reader.readAsDataURL(file);
  });
}

export async function callCoffeeAnalysisApi(
  file: File,
  locale: Locale,
  accessToken: string | null,
  userName?: string,
): Promise<CoffeeAnalysisResult> {
  const base64 = await fileToBase64(file);
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (accessToken) headers["Authorization"] = `Bearer ${accessToken}`;
  const res = await fetch("/api/ai/coffee", {
    method: "POST",
    headers,
    body: JSON.stringify({
      imageBase64: base64,
      mimeType: file.type,
      locale,
      ...(userName ? { userName } : {}),
    }),
  });
  const payload = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const code = payload["code"];
    const errMsg = typeof payload["error"] === "string" ? payload["error"] : undefined;
    if (res.status === 503 && code === "api_key_missing")
      throw new ServiceError("not_configured", errMsg);
    if (res.status === 422 && code === "not_a_coffee_cup")
      throw new ServiceError("not_a_coffee_cup", errMsg);
    if (res.status === 429 && code === "daily_limit") throw new ServiceError("daily_limit", errMsg);
    if (res.status === 429) throw new ServiceError("rate_limited", errMsg);
    if (res.status === 403) throw new ServiceError("premium_required", errMsg);
    if (res.status === 401) throw new ServiceError("unauthorized", errMsg);
    throw new ServiceError("unknown", errMsg);
  }
  const symbols = Array.isArray(payload["symbols"])
    ? payload["symbols"].filter((s): s is string => typeof s === "string")
    : [];
  const str = (k: string) => (typeof payload[k] === "string" ? (payload[k] as string) : "");
  return {
    symbols,
    love: str("love"),
    career: str("career"),
    money: str("money"),
    general: str("general"),
    interpretation: str("interpretation"),
  };
}

export function createLocalServices(): Services {
  const listeners = new Set<(s: Session | null) => void>();
  const emit = (s: Session | null) => listeners.forEach((cb) => cb(s));
  const startSession = (email: string): Session => {
    const session: Session = { userId: demoUserId(email), email: email.trim().toLowerCase() };
    write("session", session);
    emit(session);
    return session;
  };

  return {
    mode: "demo",
    auth: {
      async getSession() {
        return read<Session | null>("session", null);
      },
      async getAccessToken() {
        return null;
      },
      onChange(cb) {
        listeners.add(cb);
        return () => listeners.delete(cb);
      },
      async signUp(email) {
        return { session: startSession(email), needsEmailConfirmation: false };
      },
      async signIn(email) {
        return startSession(email);
      },
      async signOut() {
        remove("session");
        emit(null);
      },
      async requestPasswordReset() {
        throw new ServiceError("not_configured");
      },
      async updatePassword() {
        throw new ServiceError("not_configured");
      },
      async hasRecoverySession() {
        return false;
      },
    },
    profiles: {
      async get(userId) {
        return read<Profile | null>(`profile.${userId}`, null);
      },
      async save(profile) {
        write(`profile.${profile.userId}`, profile);
        return profile;
      },
    },
    preferences: {
      async get(userId) {
        const stored = read<Partial<Preferences>>(`prefs.${userId}`, {});
        return {
          ...DEFAULT_PREFERENCES,
          ...stored,
          notifications: { ...DEFAULT_PREFERENCES.notifications, ...stored.notifications },
        };
      },
      async save(userId, prefs) {
        write(`prefs.${userId}`, prefs);
        return prefs;
      },
    },
    readings: {
      async list(userId) {
        return read<Reading[]>(`readings.${userId}`, []);
      },
      async create(reading) {
        const full: Reading = { ...reading, id: createId(), createdAt: new Date().toISOString() };
        const all = read<Reading[]>(`readings.${reading.userId}`, []);
        write(`readings.${reading.userId}`, [full, ...all].slice(0, 200));
        return full;
      },
      async remove(userId, id) {
        const all = read<Reading[]>(`readings.${userId}`, []);
        write(
          `readings.${userId}`,
          all.filter((r) => r.id !== id),
        );
      },
      async clear(userId) {
        remove(`readings.${userId}`);
      },
    },
    journal: {
      async list(userId) {
        const all = read<JournalEntry[]>(`journal.${userId}`, []);
        return [...all].sort(
          (a, b) =>
            b.entryDate.localeCompare(a.entryDate) || b.createdAt.localeCompare(a.createdAt),
        );
      },
      async create(entry) {
        const now = new Date().toISOString();
        const full: JournalEntry = { ...entry, id: createId(), createdAt: now, updatedAt: now };
        const all = read<JournalEntry[]>(`journal.${entry.userId}`, []);
        write(`journal.${entry.userId}`, [full, ...all].slice(0, 500));
        return full;
      },
      async update(userId, id, patch) {
        const all = read<JournalEntry[]>(`journal.${userId}`, []);
        let updated: JournalEntry | null = null;
        const next = all.map((e) => {
          if (e.id !== id) return e;
          updated = { ...e, ...patch, updatedAt: new Date().toISOString() };
          return updated;
        });
        if (!updated) throw new ServiceError("unknown", "Journal entry not found");
        write(`journal.${userId}`, next);
        return updated;
      },
      async remove(userId, id) {
        const all = read<JournalEntry[]>(`journal.${userId}`, []);
        write(
          `journal.${userId}`,
          all.filter((e) => e.id !== id),
        );
      },
      async clear(userId) {
        remove(`journal.${userId}`);
      },
    },
    aiChats: {
      async listThreads(userId) {
        return buildThreadSummaries(read<AiChatMessage[]>(`ai.${userId}`, []));
      },
      async listMessages(userId, threadId) {
        return read<AiChatMessage[]>(`ai.${userId}`, [])
          .filter((m) => m.threadId === threadId)
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      },
      async listAllMessages(userId) {
        return read<AiChatMessage[]>(`ai.${userId}`, []).sort((a, b) =>
          a.createdAt.localeCompare(b.createdAt),
        );
      },
      async appendMessage(userId, threadId, role, content) {
        const full: AiChatMessage = {
          id: createId(),
          userId,
          threadId,
          role,
          content,
          createdAt: new Date().toISOString(),
        };
        const all = read<AiChatMessage[]>(`ai.${userId}`, []);
        write(`ai.${userId}`, [...all, full].slice(-400));
        return full;
      },
      async removeThread(userId, threadId) {
        const all = read<AiChatMessage[]>(`ai.${userId}`, []);
        write(
          `ai.${userId}`,
          all.filter((m) => m.threadId !== threadId),
        );
      },
      async clearAll(userId) {
        remove(`ai.${userId}`);
      },
    },
    media: {
      async saveCoffeePhoto(userId) {
        return {
          id: createId(),
          userId,
          storagePath: null,
          kind: "coffee_cup",
          status: "local_only",
          createdAt: new Date().toISOString(),
        };
      },
      async updateStatus() {
        // Demo mode does not persist media records remotely.
      },
    },
    coffeeAnalysis: {
      configured: true,
      async analyze(file, locale, userName) {
        return callCoffeeAnalysisApi(file, locale, null, userName);
      },
    },
    entitlements: {
      async get() {
        return NO_ENTITLEMENT;
      },
    },
    roles: {
      async list() {
        return [];
      },
    },
    account: {
      async getDeletionRequest(userId) {
        return read<DeletionRequest | null>(`deletion.${userId}`, null);
      },
      async requestDeletion(userId) {
        const req: DeletionRequest = { requestedAt: new Date().toISOString(), status: "pending" };
        write(`deletion.${userId}`, req);
        return req;
      },
      async deleteAccount(userId) {
        remove(`profile.${userId}`);
        remove(`prefs.${userId}`);
        remove(`readings.${userId}`);
        remove(`journal.${userId}`);
        remove(`ai.${userId}`);
        remove(`deletion.${userId}`);
        remove("session");
        emit(null);
        return { deleted: true };
      },
    },
    editorial: {
      async list(type, locale) {
        return read<EditorialContent[]>("editorial", [])
          .filter((item) => item.type === type && item.locale === locale)
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      },
      async create(item) {
        const full: EditorialContent = {
          ...item,
          id: createId(),
          updatedAt: new Date().toISOString(),
        };
        const all = read<EditorialContent[]>("editorial", []);
        write("editorial", [full, ...all]);
        return full;
      },
      async update(id, patch) {
        const all = read<EditorialContent[]>("editorial", []);
        let updated: EditorialContent | null = null;
        const next = all.map((item) => {
          if (item.id !== id) return item;
          updated = { ...item, ...patch, updatedAt: new Date().toISOString() };
          return updated;
        });
        if (!updated) throw new ServiceError("unknown", "Editorial item not found");
        write("editorial", next);
        return updated;
      },
      async remove(id) {
        const all = read<EditorialContent[]>("editorial", []);
        write(
          "editorial",
          all.filter((item) => item.id !== id),
        );
      },
    },
  };
}
