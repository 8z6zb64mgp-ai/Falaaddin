// Native integration boundary. The web build ships "not configured" providers.
// When the app is packaged with Capacitor, replace these with real plugins
// (see README: in-app purchases and push notifications).

import type { StorePlatform } from "@/lib/types";

export type Platform = StorePlatform | "web";

export function getPlatform(): Platform {
  if (typeof window === "undefined") return "web";
  const cap = (window as { Capacitor?: { getPlatform?: () => string } }).Capacitor;
  const p = cap?.getPlatform?.();
  return p === "ios" || p === "android" ? p : "web";
}

export const PRODUCT_IDS = {
  monthly: "yildizim_premium_monthly",
  yearly: "yildizim_premium_yearly",
} as const;
export type PlanId = keyof typeof PRODUCT_IDS;

export type PurchaseResult =
  /** Store sheet finished; entitlement becomes active only after the server verifies the receipt. */
  | { status: "pending_verification" }
  | { status: "cancelled" }
  | { status: "not_configured" }
  | { status: "error"; message: string };

export interface StoreProduct {
  plan: PlanId;
  /** Localised price string from the store, e.g. "₺149,99". Never hard-coded. */
  priceLabel: string;
}

export interface IapProvider {
  readonly configured: boolean;
  loadProducts(): Promise<StoreProduct[]>;
  purchase(plan: PlanId): Promise<PurchaseResult>;
  restore(): Promise<PurchaseResult>;
}

/** Default provider: no store SDK is wired in, so nothing can be bought. */
export const iap: IapProvider = {
  configured: false,
  async loadProducts() {
    return [];
  },
  async purchase() {
    return { status: "not_configured" };
  },
  async restore() {
    return { status: "not_configured" };
  },
};

export type PushPermission = "granted" | "denied" | "not_configured";

export interface PushProvider {
  readonly configured: boolean;
  requestPermission(): Promise<PushPermission>;
}

export const push: PushProvider = {
  configured: false,
  async requestPermission() {
    return "not_configured";
  },
};
