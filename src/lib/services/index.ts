import { getSupabaseConfig } from "./config";
import { createLocalServices } from "./local";
import { createSupabaseServices } from "./supabase";
import type { Services } from "./types";

let account: Services | null = null;
let guest: Services | null = null;
let guestMode = false;

function assertBrowser(): void {
  if (typeof window === "undefined") {
    throw new Error("Services must be used in the browser");
  }
}

/**
 * The real backend: Supabase when its env vars are set, otherwise the on-device
 * adapter. Use this for sign-in state; screens use getServices().
 */
export function getAccountServices(): Services {
  assertBrowser();
  if (!account) {
    const config = getSupabaseConfig();
    account = config ? createSupabaseServices(config) : createLocalServices();
  }
  return account;
}

/** While on, getServices() keeps every data call on this device (guest demo). */
export function setGuestMode(on: boolean): void {
  guestMode = on;
}

/**
 * Browser-only: call from effects and event handlers, never during render or SSR.
 * In guest demo it returns the on-device adapter, so sample data can never be
 * read from or written to a real account's backend. Auth stays the real one.
 */
export function getServices(): Services {
  const real = getAccountServices();
  if (!guestMode || real.mode === "demo") return real;
  guest ??= { ...createLocalServices(), auth: real.auth };
  return guest;
}

export * from "./types";
export { isSupabaseConfigured } from "./config";
