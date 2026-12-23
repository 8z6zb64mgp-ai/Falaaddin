// Supabase adapter: Auth, Postgres (RLS, owner-scoped) and private Storage.
// Table and column names match docs/supabase-schema.sql. Only the publishable
// key is used here; anything privileged (receipt verification, AI analysis,
// account deletion) runs server-side.

import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { createId } from "@/lib/id";
import {
  DEFAULT_PREFERENCES,
  NO_ENTITLEMENT,
  type AiChatMessage,
  type AiThreadSummary,
  type AppRole,
  type DeletionRequest,
  type EditorialContent,
  type EditorialType,
  type Entitlement,
  type JournalEntry,
  type Locale,
  type MoodId,
  type NotificationPrefs,
  type Preferences,
  type Profile,
  type Reading,
  type Session,
} from "@/lib/types";
import { COFFEE_BUCKET, getAppOrigin, type SupabaseConfig } from "./config";
import { callCoffeeAnalysisApi } from "./local";
import { ServiceError, type Services } from "./types";

type Row = Record<string, unknown>;

const str = (v: unknown, fallback = ""): string => (typeof v === "string" ? v : fallback);
const strOrNull = (v: unknown): string | null => (typeof v === "string" ? v : null);
const numOrNull = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) ? v : null;
const bool = (v: unknown): boolean => v === true;
const locale = (v: unknown): Locale => (v === "en" ? "en" : "tr");
const MOODS: readonly MoodId[] = ["radiant", "calm", "neutral", "reflective", "anxious", "low"];
const mood = (v: unknown): MoodId => MOODS.find((m) => m === v) ?? "neutral";
const EDITORIAL_TYPES: readonly EditorialType[] = ["daily", "weekly", "monthly", "sky_event"];
const editorialType = (v: unknown): EditorialType =>
  EDITORIAL_TYPES.find((t) => t === v) ?? "daily";

function toSession(user: User | null | undefined): Session | null {
  return user ? { userId: user.id, email: user.email ?? "" } : null;
}

function fail(
  error: {
    message?: string | undefined;
    status?: number | undefined;
    code?: string | undefined;
  } | null,
): never {
  if (typeof navigator !== "undefined" && !navigator.onLine) throw new ServiceError("offline");
  const message = error?.message ?? "";
  if (
    error?.code === "email_address_invalid" ||
    /email address .* is invalid|unable to validate email/i.test(message)
  ) {
    throw new ServiceError("invalid_email", message);
  }
  if (/invalid login credentials/i.test(message)) throw new ServiceError("invalid_credentials");
  if (/email not confirmed/i.test(message)) throw new ServiceError("email_not_confirmed");
  if (/already registered|already exists/i.test(message)) throw new ServiceError("email_in_use");
  if (/password/i.test(message) && /weak|short|least|pwned|leaked/i.test(message))
    throw new ServiceError("weak_password");
  if (
    error?.code === "over_email_send_rate_limit" ||
    /email rate limit|over_email_send_rate_limit/i.test(message)
  ) {
    throw new ServiceError("email_rate_limited", message);
  }
  if (/error sending confirmation|error sending.*e?mail|smtp/i.test(message)) {
    throw new ServiceError("email_send_failed", message);
  }
  if (error?.status === 429 || /rate limit|too many requests/i.test(message))
    throw new ServiceError("rate_limited", message);
  if (error?.status === 401) throw new ServiceError("unauthorized", message);
  if (error?.code === "42501" || error?.status === 403)
    throw new ServiceError("forbidden", message);
  console.error("[FALORA supabase]", error?.status, error?.code, message);
  throw new ServiceError("unknown", message);
}

function toProfile(r: Row): Profile {
  const time = strOrNull(r["birth_time"]);
  return {
    userId: str(r["user_id"]),
    displayName: str(r["display_name"]),
    locale: locale(r["locale"]),
    birthDate: strOrNull(r["birth_date"]),
    birthTime: time ? time.slice(0, 5) : null,
    birthTimeUnknown: bool(r["birth_time_unknown"]),
    birthCity: str(r["birth_city"]),
    birthCountry: str(r["birth_country"]),
    birthLat: numOrNull(r["birth_lat"]),
    birthLon: numOrNull(r["birth_lon"]),
    birthTz: numOrNull(r["birth_tz"]),
    aiMemoryEnabled: r["ai_memory_enabled"] === undefined ? true : bool(r["ai_memory_enabled"]),
    privacyConsentAt: strOrNull(r["privacy_consent_at"]),
    entertainmentConsentAt: strOrNull(r["entertainment_consent_at"]),
  };
}

function toReading(r: Row): Reading {
  const type = str(r["type"]);
  const input = r["input"];
  return {
    id: str(r["id"]),
    userId: str(r["user_id"]),
    type: type === "dream" || type === "coffee" || type === "compatibility" ? type : "tarot",
    locale: locale(r["locale"]),
    title: str(r["title"]),
    input: input && typeof input === "object" ? (input as Record<string, unknown>) : {},
    resultText: str(r["result_text"]),
    createdAt: str(r["created_at"]),
  };
}

function toJournalEntry(r: Row): JournalEntry {
  const rawTags = r["tags"];
  const tags = Array.isArray(rawTags)
    ? rawTags.filter((x): x is string => typeof x === "string")
    : [];
  return {
    id: str(r["id"]),
    userId: str(r["user_id"]),
    entryDate: str(r["entry_date"]),
    mood: mood(r["mood"]),
    energy: typeof r["energy"] === "number" ? Math.min(5, Math.max(1, r["energy"])) : 3,
    note: str(r["note"]),
    tags,
    createdAt: str(r["created_at"]),
    updatedAt: str(r["updated_at"]),
  };
}

function toAiMessage(r: Row): AiChatMessage {
  return {
    id: str(r["id"]),
    userId: str(r["user_id"]),
    threadId: str(r["thread_id"]),
    role: r["role"] === "assistant" ? "assistant" : "user",
    content: str(r["content"]),
    createdAt: str(r["created_at"]),
  };
}

export function createSupabaseServices(config: SupabaseConfig): Services {
  const client: SupabaseClient = createClient(config.url, config.publishableKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  let recovery = false;
  client.auth.onAuthStateChange((event) => {
    if (event === "PASSWORD_RECOVERY") recovery = true;
  });

  const getAccessToken = async (): Promise<string | null> => {
    const { data } = await client.auth.getSession();
    const session = data.session;
    if (!session) return null;
    const expiresAtMs = (session.expires_at ?? 0) * 1000;
    if (expiresAtMs > 0 && expiresAtMs - Date.now() < 60_000) {
      const refreshed = await client.auth.refreshSession();
      if (refreshed.data.session?.access_token) return refreshed.data.session.access_token;
      return expiresAtMs > Date.now() ? session.access_token : null;
    }
    return session.access_token;
  };

  return {
    mode: "supabase",
    auth: {
      async getSession() {
        const { data, error } = await client.auth.getUser();
        if (error) return null;
        return toSession(data.user);
      },
      getAccessToken,
      onChange(cb) {
        const { data } = client.auth.onAuthStateChange((_event, session) =>
          cb(toSession(session?.user)),
        );
        return () => data.subscription.unsubscribe();
      },
      async signUp(email, password, userLocale) {
        const { data, error } = await client.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${getAppOrigin()}/auth?verified=1`,
            data: { locale: userLocale },
          },
        });
        if (error) fail(error);
        const session = data.session ? toSession(data.session.user) : null;
        return { session, needsEmailConfirmation: session === null };
      },
      async signIn(email, password) {
        const { data, error } = await client.auth.signInWithPassword({ email, password });
        if (error) fail(error);
        const session = toSession(data.user);
        if (!session) throw new ServiceError("unknown");
        return session;
      },
      async signOut() {
        const { error } = await client.auth.signOut();
        if (error) fail(error);
      },
      async requestPasswordReset(email) {
        const { error } = await client.auth.resetPasswordForEmail(email, {
          redirectTo: `${getAppOrigin()}/reset-password`,
        });
        if (error) fail(error);
      },
      async updatePassword(password) {
        const { error } = await client.auth.updateUser({ password });
        if (error) fail(error);
        recovery = false;
      },
      async hasRecoverySession() {
        if (recovery) return true;
        const { data } = await client.auth.getSession();
        return data.session !== null && window.location.hash.includes("type=recovery");
      },
    },
    profiles: {
      async get(userId) {
        const { data, error } = await client
          .from("profiles")
          .select("*")
          .eq("user_id", userId)
          .maybeSingle();
        if (error) fail(error);
        return data ? toProfile(data as Row) : null;
      },
      async save(p) {
        const { data, error } = await client
          .from("profiles")
          .upsert(
            {
              user_id: p.userId,
              display_name: p.displayName,
              locale: p.locale,
              birth_date: p.birthDate,
              birth_time: p.birthTimeUnknown ? null : p.birthTime,
              birth_time_unknown: p.birthTimeUnknown,
              birth_city: p.birthCity,
              birth_country: p.birthCountry,
              birth_lat: p.birthLat ?? null,
              birth_lon: p.birthLon ?? null,
              birth_tz: p.birthTz ?? null,
              ai_memory_enabled: p.aiMemoryEnabled ?? true,
              privacy_consent_at: p.privacyConsentAt,
              entertainment_consent_at: p.entertainmentConsentAt,
            },
            { onConflict: "user_id" },
          )
          .select("*")
          .single();
        if (error) fail(error);
        return toProfile(data as Row);
      },
    },
    preferences: {
      async get(userId) {
        const { data, error } = await client
          .from("user_preferences")
          .select("*")
          .eq("user_id", userId)
          .maybeSingle();
        if (error) fail(error);
        if (!data) return DEFAULT_PREFERENCES;
        const r = data as Row;
        const n = (
          r["notifications"] && typeof r["notifications"] === "object" ? r["notifications"] : {}
        ) as Partial<NotificationPrefs>;
        return {
          locale: locale(r["locale"]),
          notifications: { ...DEFAULT_PREFERENCES.notifications, ...n },
          personalization: bool(r["personalization"]),
          analytics: bool(r["analytics"]),
        } satisfies Preferences;
      },
      async save(userId, prefs) {
        const { error } = await client.from("user_preferences").upsert(
          {
            user_id: userId,
            locale: prefs.locale,
            notifications: prefs.notifications,
            personalization: prefs.personalization,
            analytics: prefs.analytics,
          },
          { onConflict: "user_id" },
        );
        if (error) fail(error);
        return prefs;
      },
    },
    readings: {
      async list(userId) {
        const { data, error } = await client
          .from("readings")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .limit(200);
        if (error) fail(error);
        return ((data ?? []) as Row[]).map(toReading);
      },
      async create(r) {
        const { data, error } = await client
          .from("readings")
          .insert({
            user_id: r.userId,
            type: r.type,
            locale: r.locale,
            title: r.title,
            input: r.input,
            result_text: r.resultText,
          })
          .select("*")
          .single();
        if (error) fail(error);
        return toReading(data as Row);
      },
      async remove(userId, id) {
        const { error } = await client.from("readings").delete().eq("id", id).eq("user_id", userId);
        if (error) fail(error);
      },
      async clear(userId) {
        const { error } = await client.from("readings").delete().eq("user_id", userId);
        if (error) fail(error);
      },
    },
    journal: {
      async list(userId) {
        const { data, error } = await client
          .from("journal_entries")
          .select("*")
          .eq("user_id", userId)
          .order("entry_date", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(500);
        if (error) fail(error);
        return ((data ?? []) as Row[]).map(toJournalEntry);
      },
      async create(entry) {
        const { data, error } = await client
          .from("journal_entries")
          .insert({
            user_id: entry.userId,
            entry_date: entry.entryDate,
            mood: entry.mood,
            energy: entry.energy,
            note: entry.note,
            tags: entry.tags,
          })
          .select("*")
          .single();
        if (error) fail(error);
        return toJournalEntry(data as Row);
      },
      async update(userId, id, patch) {
        const rowPatch: Row = { updated_at: new Date().toISOString() };
        if (patch.entryDate !== undefined) rowPatch["entry_date"] = patch.entryDate;
        if (patch.mood !== undefined) rowPatch["mood"] = patch.mood;
        if (patch.energy !== undefined) rowPatch["energy"] = patch.energy;
        if (patch.note !== undefined) rowPatch["note"] = patch.note;
        if (patch.tags !== undefined) rowPatch["tags"] = patch.tags;
        const { data, error } = await client
          .from("journal_entries")
          .update(rowPatch)
          .eq("id", id)
          .eq("user_id", userId)
          .select("*")
          .single();
        if (error) fail(error);
        return toJournalEntry(data as Row);
      },
      async remove(userId, id) {
        const { error } = await client
          .from("journal_entries")
          .delete()
          .eq("id", id)
          .eq("user_id", userId);
        if (error) fail(error);
      },
      async clear(userId) {
        const { error } = await client.from("journal_entries").delete().eq("user_id", userId);
        if (error) fail(error);
      },
    },
    aiChats: {
      async listThreads(userId) {
        const { data, error } = await client
          .from("ai_messages")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: true })
          .limit(400);
        if (error) fail(error);
        const messages = ((data ?? []) as Row[]).map(toAiMessage);
        const map = new Map<string, AiChatMessage[]>();
        for (const m of messages) {
          const list = map.get(m.threadId) ?? [];
          list.push(m);
          map.set(m.threadId, list);
        }
        return Array.from(map.entries())
          .map(([threadId, list]): AiThreadSummary => {
            const firstUser = list.find((m) => m.role === "user");
            const last = list[list.length - 1];
            return {
              threadId,
              title: (firstUser?.content ?? list[0]?.content ?? "").slice(0, 60),
              lastMessageAt: last?.createdAt ?? new Date().toISOString(),
              messageCount: list.length,
            };
          })
          .sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt));
      },
      async listMessages(userId, threadId) {
        const { data, error } = await client
          .from("ai_messages")
          .select("*")
          .eq("user_id", userId)
          .eq("thread_id", threadId)
          .order("created_at", { ascending: true })
          .limit(200);
        if (error) fail(error);
        return ((data ?? []) as Row[]).map(toAiMessage);
      },
      async listAllMessages(userId) {
        const { data, error } = await client
          .from("ai_messages")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: true })
          .limit(400);
        if (error) fail(error);
        return ((data ?? []) as Row[]).map(toAiMessage);
      },
      async appendMessage(userId, threadId, role, content) {
        const { data, error } = await client
          .from("ai_messages")
          .insert({ user_id: userId, thread_id: threadId, role, content })
          .select("*")
          .single();
        if (error) fail(error);
        return toAiMessage(data as Row);
      },
      async removeThread(userId, threadId) {
        const { error } = await client
          .from("ai_messages")
          .delete()
          .eq("user_id", userId)
          .eq("thread_id", threadId);
        if (error) fail(error);
      },
      async clearAll(userId) {
        const { error } = await client.from("ai_messages").delete().eq("user_id", userId);
        if (error) fail(error);
      },
    },
    media: {
      async saveCoffeePhoto(userId, file) {
        const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
        const path = `${userId}/${createId()}.${ext}`;
        const upload = await client.storage.from(COFFEE_BUCKET).upload(path, file, {
          contentType: file.type,
          upsert: false,
        });
        if (upload.error) fail(upload.error);
        const { data, error } = await client
          .from("uploaded_media")
          .insert({ user_id: userId, storage_path: path, kind: "coffee_cup", status: "uploaded" })
          .select("*")
          .single();
        if (error) fail(error);
        const r = data as Row;
        return {
          id: str(r["id"]),
          userId,
          storagePath: path,
          kind: "coffee_cup",
          status: "uploaded",
          createdAt: str(r["created_at"]),
        };
      },
      async updateStatus(userId, id, status) {
        const { error } = await client
          .from("uploaded_media")
          .update({ status })
          .eq("id", id)
          .eq("user_id", userId);
        if (error) fail(error);
      },
    },
    coffeeAnalysis: {
      configured: true,
      async analyze(file, userLocale, userName) {
        const token = await getAccessToken();
        return callCoffeeAnalysisApi(file, userLocale, token, userName);
      },
    },
    entitlements: {
      async get(userId) {
        const { data, error } = await client
          .from("subscription_entitlements")
          .select("*")
          .eq("user_id", userId)
          .order("verified_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (error) fail(error);
        if (!data) return NO_ENTITLEMENT;
        const r = data as Row;
        const status = str(r["status"]);
        const platform = str(r["platform"]);
        return {
          status:
            status === "active" || status === "grace" || status === "expired" ? status : "none",
          platform: platform === "ios" || platform === "android" ? platform : null,
          productId: strOrNull(r["product_id"]),
          expiresAt: strOrNull(r["expires_at"]),
          verifiedAt: strOrNull(r["verified_at"]),
        } satisfies Entitlement;
      },
    },
    roles: {
      async list(userId) {
        const { data, error } = await client
          .from("user_roles")
          .select("role")
          .eq("user_id", userId);
        if (error) fail(error);
        return ((data ?? []) as Row[])
          .map((r) => str(r["role"]))
          .filter((r): r is AppRole => r === "admin" || r === "editor");
      },
    },
    account: {
      async getDeletionRequest(userId) {
        const { data, error } = await client
          .from("account_deletion_requests")
          .select("*")
          .eq("user_id", userId)
          .order("requested_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (error) fail(error);
        if (!data) return null;
        const r = data as Row;
        const status = str(r["status"]);
        return {
          requestedAt: str(r["requested_at"]),
          status: status === "processing" || status === "done" ? status : "pending",
        } satisfies DeletionRequest;
      },
      async requestDeletion(userId) {
        const { data, error } = await client
          .from("account_deletion_requests")
          .insert({ user_id: userId })
          .select("*")
          .single();
        if (error) fail(error);
        return { requestedAt: str((data as Row)["requested_at"]), status: "pending" };
      },
      async deleteAccount() {
        const token = await getAccessToken();
        if (!token) throw new ServiceError("unauthorized");
        const res = await fetch("/api/account/delete", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ confirm: true }),
        });
        const payload = (await res.json().catch(() => ({}))) as Record<string, unknown>;
        if (!res.ok) {
          const code = payload["code"];
          const msg = typeof payload["error"] === "string" ? payload["error"] : undefined;
          if (res.status === 503 && code === "not_configured")
            throw new ServiceError("not_configured", msg);
          if (res.status === 401) throw new ServiceError("unauthorized", msg);
          if (res.status === 429) throw new ServiceError("rate_limited", msg);
          throw new ServiceError("unknown", msg);
        }
        await client.auth.signOut().catch(() => {});
        return { deleted: true };
      },
    },
    editorial: {
      async list(type, contentLocale) {
        const { data, error } = await client
          .from("editorial_content")
          .select("*")
          .eq("type", type)
          .eq("locale", contentLocale)
          .order("updated_at", { ascending: false });
        if (error) fail(error);
        return ((data ?? []) as Row[]).map((r): EditorialContent => ({
          id: str(r["id"]),
          type,
          locale: contentLocale,
          title: str(r["title"]),
          body: str(r["body"]),
          state: r["state"] === "published" ? "published" : "draft",
          updatedAt: str(r["updated_at"]),
        }));
      },
      async create(item) {
        const { data, error } = await client
          .from("editorial_content")
          .insert({
            type: item.type,
            locale: item.locale,
            title: item.title,
            body: item.body,
            state: item.state,
            updated_at: new Date().toISOString(),
          })
          .select("*")
          .single();
        if (error) fail(error);
        const r = data as Row;
        return {
          id: str(r["id"]),
          type: editorialType(r["type"]),
          locale: str(r["locale"]) === "en" ? "en" : "tr",
          title: str(r["title"]),
          body: str(r["body"]),
          state: r["state"] === "published" ? "published" : "draft",
          updatedAt: str(r["updated_at"]),
        };
      },
      async update(id, patch) {
        const row: Row = { updated_at: new Date().toISOString() };
        if (patch.type !== undefined) row["type"] = patch.type;
        if (patch.locale !== undefined) row["locale"] = patch.locale;
        if (patch.title !== undefined) row["title"] = patch.title;
        if (patch.body !== undefined) row["body"] = patch.body;
        if (patch.state !== undefined) row["state"] = patch.state;
        const { data, error } = await client
          .from("editorial_content")
          .update(row)
          .eq("id", id)
          .select("*")
          .single();
        if (error) fail(error);
        const r = data as Row;
        return {
          id: str(r["id"]),
          type: editorialType(r["type"]),
          locale: str(r["locale"]) === "en" ? "en" : "tr",
          title: str(r["title"]),
          body: str(r["body"]),
          state: r["state"] === "published" ? "published" : "draft",
          updatedAt: str(r["updated_at"]),
        };
      },
      async remove(id) {
        const { error } = await client.from("editorial_content").delete().eq("id", id);
        if (error) fail(error);
      },
    },
  };
}
