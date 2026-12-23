// Public Supabase configuration. Both values are publishable (safe in the
// browser); the service-role key must never appear in client code.

export interface SupabaseConfig {
  url: string;
  publishableKey: string;
}

export const COFFEE_BUCKET = "coffee-photos";

export function getSupabaseConfig(): SupabaseConfig | null {
  const url = import.meta.env["VITE_SUPABASE_URL"] as string | undefined;
  const publishableKey = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined;
  if (!url || !publishableKey) return null;
  return { url, publishableKey };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}
