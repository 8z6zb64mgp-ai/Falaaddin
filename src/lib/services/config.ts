// Public Supabase configuration. Both values are publishable (safe in the
// browser); the service-role key must never appear in client code.

export interface SupabaseConfig {
  url: string;
  publishableKey: string;
}

export const COFFEE_BUCKET = "coffee-photos";

function readPublicMeta(name: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  const value = document.querySelector(`meta[name="${name}"]`)?.getAttribute("content")?.trim();
  return value || undefined;
}

export function getSupabaseConfig(): SupabaseConfig | null {
  const url =
    (import.meta.env["VITE_SUPABASE_URL"] as string | undefined)?.trim() ||
    readPublicMeta("falora:supabase-url");
  const publishableKey =
    (import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined)?.trim() ||
    readPublicMeta("falora:supabase-key");
  if (!url || !publishableKey) return null;
  return { url, publishableKey };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

/** Canonical origin for auth email redirects; falls back to the active browser origin. */
export function getAppOrigin(): string {
  const configured =
    (import.meta.env["VITE_PUBLIC_APP_URL"] as string | undefined)?.trim() ||
    readPublicMeta("falora:public-app-url");
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.origin;
      }
    } catch {
      // Ignore invalid URL and fall back to current origin.
    }
  }
  return window.location.origin;
}
