// Domain types shared by the UI and every backend adapter. They mirror the
// proposed Supabase schema in docs/supabase-schema.sql (snake_case there).

export type Locale = "tr" | "en";
export type L10n = Record<Locale, string>;

export interface Session {
  userId: string;
  email: string;
}

export interface Profile {
  userId: string;
  displayName: string;
  locale: Locale;
  /** ISO date, yyyy-mm-dd */
  birthDate: string | null;
  /** HH:mm, local time at birth place. Null whenever birthTimeUnknown is true. */
  birthTime: string | null;
  birthTimeUnknown: boolean;
  birthCity: string;
  birthCountry: string;
  /** Geodetic latitude of birth city (-90..90), null if unknown. */
  birthLat?: number | null;
  /** Geodetic longitude of birth city (-180..180), null if unknown. */
  birthLon?: number | null;
  /** UTC offset in hours at birth city (e.g. +3 for Türkiye), null if unknown. */
  birthTz?: number | null;
  /** Whether Yıldızım AI may use prior conversation messages as context. */
  aiMemoryEnabled?: boolean;
  privacyConsentAt: string | null;
  entertainmentConsentAt: string | null;
}

export interface NotificationPrefs {
  dailyHoroscope: boolean;
  dailyHoroscopeTime?: string;
  morningMotivation?: boolean;
  morningMotivationTime?: string;
  moonEvents: boolean;
  transitAlerts?: boolean;
  readingReminders: boolean;
  journalReminder?: boolean;
  journalReminderTime?: string;
  productNews: boolean;
}

export interface Preferences {
  locale: Locale;
  notifications: NotificationPrefs;
  /** On by default (covered by sign-up consent); the user can switch it off. */
  personalization: boolean;
  /** Optional, off by default: anonymous usage statistics. */
  analytics: boolean;
}

export type ReadingType = "tarot" | "dream" | "coffee" | "compatibility";

export interface Reading {
  id: string;
  userId: string;
  type: ReadingType;
  locale: Locale;
  title: string;
  /** Non-sensitive input summary (spread size, signs, dream text, focus area). */
  input: Record<string, unknown>;
  /** Text shown to the user. */
  resultText: string;
  createdAt: string;
}

export type NewReading = Omit<Reading, "id" | "createdAt">;

export type MoodId = "radiant" | "calm" | "neutral" | "reflective" | "anxious" | "low";

export interface JournalEntry {
  id: string;
  userId: string;
  /** ISO date YYYY-MM-DD (local date of the entry). */
  entryDate: string;
  mood: MoodId;
  /** 1..5 subjective energy score. */
  energy: number;
  note: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export type NewJournalEntry = Omit<JournalEntry, "id" | "createdAt" | "updatedAt">;

export interface AiChatMessage {
  id: string;
  userId: string;
  threadId: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export interface AiThreadSummary {
  threadId: string;
  title: string;
  lastMessageAt: string;
  messageCount: number;
}

export type MediaStatus = "local_only" | "uploaded" | "analysis_pending" | "analyzed" | "failed";

export interface UploadedMedia {
  id: string;
  userId: string;
  /** Path inside the private bucket; null while the file exists only on this device. */
  storagePath: string | null;
  kind: "coffee_cup";
  status: MediaStatus;
  createdAt: string;
}

export type EntitlementStatus = "none" | "active" | "grace" | "expired";
export type StorePlatform = "ios" | "android";

/** Written only by the server after store receipt verification. Read-only for clients. */
export interface Entitlement {
  status: EntitlementStatus;
  platform: StorePlatform | null;
  productId: string | null;
  expiresAt: string | null;
  verifiedAt: string | null;
}

export const NO_ENTITLEMENT: Entitlement = {
  status: "none",
  platform: null,
  productId: null,
  expiresAt: null,
  verifiedAt: null,
};

export type AppRole = "admin" | "editor";

export interface DeletionRequest {
  requestedAt: string;
  status: "pending" | "processing" | "done";
}

export type EditorialType = "daily" | "weekly" | "monthly" | "sky_event";

export interface EditorialContent {
  id: string;
  type: EditorialType;
  locale: Locale;
  title: string;
  body: string;
  state: "draft" | "published";
  updatedAt: string;
}

export const DEFAULT_PREFERENCES: Preferences = {
  locale: "tr",
  notifications: {
    dailyHoroscope: false,
    dailyHoroscopeTime: "09:00",
    morningMotivation: false,
    morningMotivationTime: "08:00",
    moonEvents: false,
    transitAlerts: false,
    readingReminders: false,
    journalReminder: false,
    journalReminderTime: "21:30",
    productNews: false,
  },
  personalization: true,
  analytics: false,
};
