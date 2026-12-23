// Backend boundary. The UI talks only to these interfaces; adapters live beside
// this file (supabase.ts for the real backend, local.ts for on-device demo mode).

import type {
  AiChatMessage,
  AiThreadSummary,
  AppRole,
  DeletionRequest,
  EditorialContent,
  EditorialType,
  Entitlement,
  JournalEntry,
  Locale,
  NewJournalEntry,
  NewReading,
  Preferences,
  Profile,
  Reading,
  Session,
  UploadedMedia,
} from "@/lib/types";

export type ServiceErrorCode =
  | "not_configured"
  | "invalid_credentials"
  | "invalid_email"
  | "email_in_use"
  | "email_not_confirmed"
  | "email_send_failed"
  | "weak_password"
  | "offline"
  | "unauthorized"
  | "forbidden"
  | "premium_required"
  | "daily_limit"
  | "rate_limited"
  | "email_rate_limited"
  | "not_a_coffee_cup"
  | "unknown";

export class ServiceError extends Error {
  readonly code: ServiceErrorCode;
  constructor(code: ServiceErrorCode, message?: string) {
    super(message ?? code);
    this.name = "ServiceError";
    this.code = code;
  }
}

export function errorCode(e: unknown): ServiceErrorCode {
  if (e instanceof ServiceError) return e.code;
  if (typeof navigator !== "undefined" && !navigator.onLine) return "offline";
  return "unknown";
}

export interface SignUpResult {
  session: Session | null;
  /** True when the account exists but the email must be confirmed before sign-in. */
  needsEmailConfirmation: boolean;
}

export interface AuthService {
  getSession(): Promise<Session | null>;
  getAccessToken(): Promise<string | null>;
  onChange(cb: (session: Session | null) => void): () => void;
  signUp(email: string, password: string, locale: Locale): Promise<SignUpResult>;
  signIn(email: string, password: string): Promise<Session>;
  signOut(): Promise<void>;
  requestPasswordReset(email: string): Promise<void>;
  /** Only valid inside a recovery session opened from the reset email. */
  updatePassword(password: string): Promise<void>;
  hasRecoverySession(): Promise<boolean>;
}

export interface CoffeeAnalysisResult {
  symbols: string[];
  love: string;
  career: string;
  money: string;
  general: string;
  interpretation: string;
}

export interface Services {
  /** "supabase" when a project is configured through env vars, otherwise on-device demo. */
  readonly mode: "supabase" | "demo";
  auth: AuthService;
  profiles: {
    get(userId: string): Promise<Profile | null>;
    save(profile: Profile): Promise<Profile>;
  };
  preferences: {
    get(userId: string): Promise<Preferences>;
    save(userId: string, prefs: Preferences): Promise<Preferences>;
  };
  readings: {
    list(userId: string): Promise<Reading[]>;
    create(reading: NewReading): Promise<Reading>;
    remove(userId: string, id: string): Promise<void>;
    clear(userId: string): Promise<void>;
  };
  journal: {
    list(userId: string): Promise<JournalEntry[]>;
    create(entry: NewJournalEntry): Promise<JournalEntry>;
    update(
      userId: string,
      id: string,
      patch: Partial<Pick<JournalEntry, "entryDate" | "mood" | "energy" | "note" | "tags">>,
    ): Promise<JournalEntry>;
    remove(userId: string, id: string): Promise<void>;
    clear(userId: string): Promise<void>;
  };
  aiChats: {
    listThreads(userId: string): Promise<AiThreadSummary[]>;
    listMessages(userId: string, threadId: string): Promise<AiChatMessage[]>;
    listAllMessages(userId: string): Promise<AiChatMessage[]>;
    appendMessage(
      userId: string,
      threadId: string,
      role: "user" | "assistant",
      content: string,
    ): Promise<AiChatMessage>;
    removeThread(userId: string, threadId: string): Promise<void>;
    clearAll(userId: string): Promise<void>;
  };
  media: {
    /** Stores a coffee cup photo. In demo mode nothing leaves the device. */
    saveCoffeePhoto(userId: string, file: File): Promise<UploadedMedia>;
    /** Updates status after analysis finishes or fails. */
    updateStatus(userId: string, id: string, status: UploadedMedia["status"]): Promise<void>;
  };
  coffeeAnalysis: {
    readonly configured: boolean;
    /** Calls server-side Gemini vision route; never invents symbols when unavailable or failed. */
    analyze(file: File, locale: Locale, userName?: string): Promise<CoffeeAnalysisResult>;
  };
  entitlements: {
    /** Read-only for clients: rows are written by the server after receipt verification. */
    get(userId: string): Promise<Entitlement>;
  };
  roles: {
    /** Roles come from a server-controlled table, never from user metadata. */
    list(userId: string): Promise<AppRole[]>;
  };
  account: {
    getDeletionRequest(userId: string): Promise<DeletionRequest | null>;
    requestDeletion(userId: string): Promise<DeletionRequest>;
    /** Calls server-side DELETE flow when configured, or wipes demo state locally. */
    deleteAccount(userId: string): Promise<{ deleted: boolean }>;
  };
  editorial: {
    list(type: EditorialType, locale: Locale): Promise<EditorialContent[]>;
    create(item: Omit<EditorialContent, "id" | "updatedAt">): Promise<EditorialContent>;
    update(
      id: string,
      patch: Partial<Pick<EditorialContent, "type" | "locale" | "title" | "body" | "state">>,
    ): Promise<EditorialContent>;
    remove(id: string): Promise<void>;
  };
}
