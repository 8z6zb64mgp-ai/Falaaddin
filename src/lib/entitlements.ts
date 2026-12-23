import type { Entitlement, Reading } from "@/lib/types";

/** Features whose access differs between free and premium. */
export type Feature =
  | "tarot_one_card"
  | "tarot_three_cards"
  | "dream"
  | "coffee"
  | "compatibility"
  | "reading_weekly"
  | "reading_monthly"
  | "daily_horoscope"
  | "ai_chat"
  | "chart_detailed"
  | "transits_advanced"
  | "journal_reports";

type Rule = { free: "unlimited" | "none" | { perDay: number } };

/** Single source of truth for gating. Premium always has full access. */
export const FEATURE_RULES: Record<Feature, Rule> = {
  daily_horoscope: { free: "unlimited" },
  tarot_one_card: { free: "unlimited" },
  tarot_three_cards: { free: "none" },
  dream: { free: { perDay: 1 } },
  coffee: { free: { perDay: 1 } },
  compatibility: { free: "unlimited" },
  reading_weekly: { free: "unlimited" },
  reading_monthly: { free: "none" },
  ai_chat: { free: "none" },
  chart_detailed: { free: "none" },
  transits_advanced: { free: "none" },
  journal_reports: { free: "none" },
};

export function isPremium(entitlement: Entitlement, now: Date = new Date()): boolean {
  if (entitlement.status !== "active" && entitlement.status !== "grace") return false;
  // Only server-verified entitlements count.
  if (!entitlement.verifiedAt) return false;
  if (entitlement.expiresAt && new Date(entitlement.expiresAt).getTime() <= now.getTime())
    return false;
  return true;
}

export type Access =
  { allowed: true } | { allowed: false; reason: "premium_required" | "daily_limit" };

export function checkAccess(feature: Feature, premium: boolean, usedToday = 0): Access {
  if (premium) return { allowed: true };
  const rule = FEATURE_RULES[feature].free;
  if (rule === "unlimited") return { allowed: true };
  if (rule === "none") return { allowed: false, reason: "premium_required" };
  return usedToday < rule.perDay ? { allowed: true } : { allowed: false, reason: "daily_limit" };
}

export function usedToday(
  readings: readonly Reading[],
  type: Reading["type"],
  now: Date = new Date(),
): number {
  const day = now.toISOString().slice(0, 10);
  return readings.filter((r) => {
    if (r.type !== type) return false;
    const created = new Date(r.createdAt);
    return !Number.isNaN(created.getTime()) && created.toISOString().slice(0, 10) === day;
  }).length;
}
