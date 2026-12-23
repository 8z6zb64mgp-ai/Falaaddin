import type { L10n } from "@/lib/types";

export type SignId =
  | "aries"
  | "taurus"
  | "gemini"
  | "cancer"
  | "leo"
  | "virgo"
  | "libra"
  | "scorpio"
  | "sagittarius"
  | "capricorn"
  | "aquarius"
  | "pisces";

export type Element = "fire" | "earth" | "air" | "water";
export type Modality = "cardinal" | "fixed" | "mutable";

export interface Sign {
  id: SignId;
  name: L10n;
  /** Text-presentation glyph (variation selector keeps it from rendering as emoji). */
  glyph: string;
  element: Element;
  modality: Modality;
  /** First day of the sign in the conventional tropical calendar: [month, day]. */
  start: readonly [number, number];
}

const g = (c: string) => `${c}\uFE0E`;

export const SIGNS: readonly Sign[] = [
  {
    id: "aries",
    name: { tr: "Koç", en: "Aries" },
    glyph: g("♈"),
    element: "fire",
    modality: "cardinal",
    start: [3, 21],
  },
  {
    id: "taurus",
    name: { tr: "Boğa", en: "Taurus" },
    glyph: g("♉"),
    element: "earth",
    modality: "fixed",
    start: [4, 20],
  },
  {
    id: "gemini",
    name: { tr: "İkizler", en: "Gemini" },
    glyph: g("♊"),
    element: "air",
    modality: "mutable",
    start: [5, 21],
  },
  {
    id: "cancer",
    name: { tr: "Yengeç", en: "Cancer" },
    glyph: g("♋"),
    element: "water",
    modality: "cardinal",
    start: [6, 21],
  },
  {
    id: "leo",
    name: { tr: "Aslan", en: "Leo" },
    glyph: g("♌"),
    element: "fire",
    modality: "fixed",
    start: [7, 23],
  },
  {
    id: "virgo",
    name: { tr: "Başak", en: "Virgo" },
    glyph: g("♍"),
    element: "earth",
    modality: "mutable",
    start: [8, 23],
  },
  {
    id: "libra",
    name: { tr: "Terazi", en: "Libra" },
    glyph: g("♎"),
    element: "air",
    modality: "cardinal",
    start: [9, 23],
  },
  {
    id: "scorpio",
    name: { tr: "Akrep", en: "Scorpio" },
    glyph: g("♏"),
    element: "water",
    modality: "fixed",
    start: [10, 23],
  },
  {
    id: "sagittarius",
    name: { tr: "Yay", en: "Sagittarius" },
    glyph: g("♐"),
    element: "fire",
    modality: "mutable",
    start: [11, 22],
  },
  {
    id: "capricorn",
    name: { tr: "Oğlak", en: "Capricorn" },
    glyph: g("♑"),
    element: "earth",
    modality: "cardinal",
    start: [12, 22],
  },
  {
    id: "aquarius",
    name: { tr: "Kova", en: "Aquarius" },
    glyph: g("♒"),
    element: "air",
    modality: "fixed",
    start: [1, 20],
  },
  {
    id: "pisces",
    name: { tr: "Balık", en: "Pisces" },
    glyph: g("♓"),
    element: "water",
    modality: "mutable",
    start: [2, 19],
  },
];

export const ELEMENT_NAMES: Record<Element, L10n> = {
  fire: { tr: "Ateş", en: "Fire" },
  earth: { tr: "Toprak", en: "Earth" },
  air: { tr: "Hava", en: "Air" },
  water: { tr: "Su", en: "Water" },
};

export function getSign(id: SignId): Sign {
  const sign = SIGNS.find((s) => s.id === id);
  if (!sign) throw new Error(`Unknown sign: ${id}`);
  return sign;
}

/**
 * Sun sign from the calendar date only (conventional tropical date ranges).
 * This is a lookup, not an ephemeris calculation: the Sun's actual ingress
 * shifts by up to a day between years, so dates on a boundary are flagged.
 */
export function sunSignFromDate(month: number, day: number): { sign: Sign; nearBoundary: boolean } {
  const ordinal = month * 100 + day;
  // Order signs by start date within the year; Capricorn wraps the new year.
  const byStart = [...SIGNS].sort(
    (a, b) => a.start[0] * 100 + a.start[1] - (b.start[0] * 100 + b.start[1]),
  );
  let current: Sign = getSign("capricorn");
  for (const s of byStart) {
    if (ordinal >= s.start[0] * 100 + s.start[1]) current = s;
  }
  const nearBoundary = SIGNS.some((s) => {
    const start = new Date(Date.UTC(2001, s.start[0] - 1, s.start[1]));
    const date = new Date(Date.UTC(2001, month - 1, day));
    const diff = Math.abs(date.getTime() - start.getTime()) / 86_400_000;
    return diff <= 1 || diff >= 364;
  });
  return { sign: current, nearBoundary };
}

/** Parses a yyyy-mm-dd string without timezone shifts. */
export function parseIsoDate(iso: string): { year: number; month: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day)
    return null;
  return { year, month, day };
}

export function sunSignFromIso(iso: string | null): { sign: Sign; nearBoundary: boolean } | null {
  if (!iso) return null;
  const p = parseIsoDate(iso);
  return p ? sunSignFromDate(p.month, p.day) : null;
}

export type Harmony = "kindred" | "complementary" | "growth";

/** Traditional element pairing, used as a reflective prompt and never as a score. */
export function elementHarmony(a: Element, b: Element): Harmony {
  if (a === b) return "kindred";
  const pair = new Set([a, b]);
  if ((pair.has("fire") && pair.has("air")) || (pair.has("earth") && pair.has("water"))) {
    return "complementary";
  }
  return "growth";
}
