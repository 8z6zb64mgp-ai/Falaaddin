// Real astronomical ephemeris calculation powered by astronomy-engine (VSOP87 / ELP2000).
// Computes geocentric tropical ecliptic longitudes, retrograde states, Ascendant,
// Midheaven, Whole Sign houses, aspects, element/modality counts, and live transits.

import * as Astronomy from "astronomy-engine";
import type { L10n, Profile } from "@/lib/types";
import { findCityCoord, resolveHistoricalOffsetHours } from "./cities";
import {
  ELEMENT_NAMES,
  parseIsoDate,
  SIGNS,
  type Element,
  type Modality,
  type Sign,
  type SignId,
} from "./zodiac";

export type PlanetId =
  | "sun"
  | "moon"
  | "mercury"
  | "venus"
  | "mars"
  | "jupiter"
  | "saturn"
  | "uranus"
  | "neptune"
  | "pluto";

export interface PlanetMeta {
  id: PlanetId;
  name: L10n;
  glyph: string;
  body: Astronomy.Body;
}

export const PLANET_META: readonly PlanetMeta[] = [
  { id: "sun", name: { tr: "Güneş", en: "Sun" }, glyph: "☉\uFE0E", body: Astronomy.Body.Sun },
  { id: "moon", name: { tr: "Ay", en: "Moon" }, glyph: "☽\uFE0E", body: Astronomy.Body.Moon },
  {
    id: "mercury",
    name: { tr: "Merkür", en: "Mercury" },
    glyph: "☿\uFE0E",
    body: Astronomy.Body.Mercury,
  },
  { id: "venus", name: { tr: "Venüs", en: "Venus" }, glyph: "♀\uFE0E", body: Astronomy.Body.Venus },
  { id: "mars", name: { tr: "Mars", en: "Mars" }, glyph: "♂\uFE0E", body: Astronomy.Body.Mars },
  {
    id: "jupiter",
    name: { tr: "Jüpiter", en: "Jupiter" },
    glyph: "♃\uFE0E",
    body: Astronomy.Body.Jupiter,
  },
  {
    id: "saturn",
    name: { tr: "Satürn", en: "Saturn" },
    glyph: "♄\uFE0E",
    body: Astronomy.Body.Saturn,
  },
  {
    id: "uranus",
    name: { tr: "Uranüs", en: "Uranus" },
    glyph: "♅\uFE0E",
    body: Astronomy.Body.Uranus,
  },
  {
    id: "neptune",
    name: { tr: "Neptün", en: "Neptune" },
    glyph: "♆\uFE0E",
    body: Astronomy.Body.Neptune,
  },
  {
    id: "pluto",
    name: { tr: "Plüton", en: "Pluto" },
    glyph: "♇\uFE0E",
    body: Astronomy.Body.Pluto,
  },
];

export type AspectType = "conjunction" | "sextile" | "square" | "trine" | "opposition";

export interface AspectDef {
  id: AspectType;
  angle: number;
  orb: number;
  symbol: string;
  name: L10n;
  harmony: "harmonious" | "dynamic" | "neutral";
}

export const ASPECT_DEFS: readonly AspectDef[] = [
  {
    id: "conjunction",
    angle: 0,
    orb: 8,
    symbol: "☌",
    name: { tr: "Kavuşum", en: "Conjunction" },
    harmony: "neutral",
  },
  {
    id: "sextile",
    angle: 60,
    orb: 5,
    symbol: "⚹",
    name: { tr: "Altıgen", en: "Sextile" },
    harmony: "harmonious",
  },
  {
    id: "square",
    angle: 90,
    orb: 7,
    symbol: "□",
    name: { tr: "Kare", en: "Square" },
    harmony: "dynamic",
  },
  {
    id: "trine",
    angle: 120,
    orb: 7,
    symbol: "△",
    name: { tr: "Üçgen", en: "Trine" },
    harmony: "harmonious",
  },
  {
    id: "opposition",
    angle: 180,
    orb: 8,
    symbol: "☍",
    name: { tr: "Karşıt", en: "Opposition" },
    harmony: "dynamic",
  },
];

export interface AnglePoint {
  lon: number;
  sign: Sign;
  degree: number;
  minute: number;
}

export interface PlanetPosition extends AnglePoint {
  id: PlanetId;
  name: L10n;
  glyph: string;
  retrograde: boolean;
  /** Whole Sign house (1..12), null when birth time or location is unknown. */
  house: number | null;
}

export interface HouseCusp {
  house: number;
  sign: Sign;
  cuspLon: number;
}

export interface NatalAspect {
  a: PlanetId;
  b: PlanetId;
  type: AspectType;
  orb: number;
  symbol: string;
  harmony: AspectDef["harmony"];
}

export interface TransitAspect {
  transitPlanet: PlanetId;
  natalPlanet: PlanetId;
  type: AspectType;
  orb: number;
  symbol: string;
  harmony: AspectDef["harmony"];
}

export interface NatalChart {
  computedAtIso: string;
  dateUtc: string;
  timeKnown: boolean;
  locationKnown: boolean;
  coords: { lat: number; lon: number; tz: number } | null;
  /** True if the Moon changed zodiac signs during the UTC birth day (matters when time is unknown). */
  moonSignUncertain: boolean;
  planets: PlanetPosition[];
  sun: PlanetPosition;
  moon: PlanetPosition;
  ascendant: AnglePoint | null;
  midheaven: AnglePoint | null;
  houses: HouseCusp[] | null;
  aspects: NatalAspect[];
  elements: Record<Element, number>;
  modalities: Record<Modality, number>;
  dominantElement: Element;
  dominantModality: Modality;
}

const norm360 = (deg: number): number => ((deg % 360) + 360) % 360;

export function longitudeToAngle(lonRaw: number): AnglePoint {
  const lon = norm360(lonRaw);
  const signIndex = Math.floor(lon / 30) % 12;
  const sign = SIGNS[signIndex] ?? SIGNS[0]!;
  const within = lon - signIndex * 30;
  let degree = Math.floor(within);
  let minute = Math.round((within - degree) * 60);
  if (minute === 60) {
    minute = 0;
    degree += 1;
  }
  return { lon, sign, degree, minute };
}

export function formatDegree(p: AnglePoint): string {
  return `${p.degree}°${String(p.minute).padStart(2, "0")}'`;
}

export function eclipticLongitude(body: Astronomy.Body, date: Date): number {
  if (body === Astronomy.Body.Moon) {
    return norm360(Astronomy.EclipticGeoMoon(date).lon);
  }
  const vec = Astronomy.GeoVector(body, date, true);
  return norm360(Astronomy.Ecliptic(vec).elon);
}

/** True obliquity of the ecliptic (mean IAU 1980 formula, arcsec accurate for centuries). */
function obliquityRad(date: Date): number {
  const jd = date.getTime() / 86_400_000 + 2440587.5;
  const T = (jd - 2451545.0) / 36525.0;
  const epsDeg = 23.439291111 - (46.815 * T + 0.00059 * T * T - 0.001813 * T * T * T) / 3600;
  return (epsDeg * Math.PI) / 180;
}

function angularDiff(a: number, b: number): number {
  const d = Math.abs(norm360(a) - norm360(b));
  return d > 180 ? 360 - d : d;
}

function signedDeltaDeg(after: number, before: number): number {
  let d = norm360(after) - norm360(before);
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

/** Calculates exact geocentric tropical planets for any UTC instant. */
export function calculateSkyPositions(date: Date): PlanetPosition[] {
  const prev = new Date(date.getTime() - 12 * 3_600_000);
  const next = new Date(date.getTime() + 12 * 3_600_000);

  return PLANET_META.map((meta) => {
    const lon = eclipticLongitude(meta.body, date);
    let retrograde = false;
    if (meta.id !== "sun" && meta.id !== "moon") {
      const lPrev = eclipticLongitude(meta.body, prev);
      const lNext = eclipticLongitude(meta.body, next);
      retrograde = signedDeltaDeg(lNext, lPrev) < 0;
    }
    return {
      ...longitudeToAngle(lon),
      id: meta.id,
      name: meta.name,
      glyph: meta.glyph,
      retrograde,
      house: null,
    };
  });
}

/** Computes Ascendant and Midheaven from UTC instant + geodetic coordinates. */
export function calculateAngles(
  date: Date,
  latDeg: number,
  lonDeg: number,
): { ascendant: AnglePoint; midheaven: AnglePoint } {
  const gstHours = Astronomy.SiderealTime(date);
  const lstDeg = norm360(gstHours * 15 + lonDeg);
  const ramc = (lstDeg * Math.PI) / 180;
  const eps = obliquityRad(date);
  const lat = (Math.max(-66, Math.min(66, latDeg)) * Math.PI) / 180;

  const mcRad = Math.atan2(Math.sin(ramc), Math.cos(ramc) * Math.cos(eps));
  const mcLon = norm360((mcRad * 180) / Math.PI);

  // Standard Meeus formula for Ascendant.
  const ascRad = Math.atan2(
    Math.cos(ramc),
    -(Math.sin(eps) * Math.tan(lat) + Math.cos(eps) * Math.sin(ramc)),
  );
  const ascLon = norm360((ascRad * 180) / Math.PI);

  return {
    ascendant: longitudeToAngle(ascLon),
    midheaven: longitudeToAngle(mcLon),
  };
}

/** Whole Sign house system: 1st house begins at 0° of the Ascendant's zodiac sign. */
function buildWholeSignHouses(ascSignId: SignId): HouseCusp[] {
  const ascIdx = SIGNS.findIndex((s) => s.id === ascSignId);
  return Array.from({ length: 12 }, (_, i) => {
    const idx = (ascIdx + i) % 12;
    const sign = SIGNS[idx]!;
    return { house: i + 1, sign, cuspLon: idx * 30 };
  });
}

function wholeSignHouseOf(planetSignId: SignId, ascSignId: SignId): number {
  const pIdx = SIGNS.findIndex((s) => s.id === planetSignId);
  const aIdx = SIGNS.findIndex((s) => s.id === ascSignId);
  return ((pIdx - aIdx + 12) % 12) + 1;
}

export function findAspectsBetween(
  listA: readonly PlanetPosition[],
  listB: readonly PlanetPosition[],
  selfCompare: boolean,
  orbMultiplier = 1,
): Array<{
  a: PlanetId;
  b: PlanetId;
  type: AspectType;
  orb: number;
  symbol: string;
  harmony: AspectDef["harmony"];
}> {
  const out: Array<{
    a: PlanetId;
    b: PlanetId;
    type: AspectType;
    orb: number;
    symbol: string;
    harmony: AspectDef["harmony"];
  }> = [];
  for (let i = 0; i < listA.length; i++) {
    const pa = listA[i]!;
    const startJ = selfCompare ? i + 1 : 0;
    for (let j = startJ; j < listB.length; j++) {
      const pb = listB[j]!;
      const sep = angularDiff(pa.lon, pb.lon);
      let best: { def: AspectDef; orb: number } | null = null;
      for (const def of ASPECT_DEFS) {
        const orb = Math.abs(sep - def.angle);
        if (orb <= def.orb * orbMultiplier && (!best || orb < best.orb)) {
          best = { def, orb };
        }
      }
      if (best) {
        out.push({
          a: pa.id,
          b: pb.id,
          type: best.def.id,
          orb: Math.round(best.orb * 10) / 10,
          symbol: best.def.symbol,
          harmony: best.def.harmony,
        });
      }
    }
  }
  return out.sort((x, y) => x.orb - y.orb);
}

export function resolveBirthCoords(
  profile: Pick<Profile, "birthCity" | "birthCountry" | "birthLat" | "birthLon" | "birthTz">,
): { lat: number; lon: number; tz: number } | null {
  if (
    typeof profile.birthLat === "number" &&
    typeof profile.birthLon === "number" &&
    Number.isFinite(profile.birthLat) &&
    Number.isFinite(profile.birthLon)
  ) {
    return {
      lat: profile.birthLat,
      lon: profile.birthLon,
      tz:
        typeof profile.birthTz === "number" && Number.isFinite(profile.birthTz)
          ? profile.birthTz
          : 0,
    };
  }
  const found = findCityCoord(profile.birthCity, profile.birthCountry);
  return found ? { lat: found.lat, lon: found.lon, tz: found.tz } : null;
}

/**
 * Calculates a real astronomical natal chart for a profile.
 * Honesty rule: if birthTimeUnknown is true or birthTime is missing,
 * Ascendant, Midheaven, and 12 Houses are strictly null (never guessed!).
 */
export function calculateNatalChart(
  profile: Pick<
    Profile,
    | "birthDate"
    | "birthTime"
    | "birthTimeUnknown"
    | "birthCity"
    | "birthCountry"
    | "birthLat"
    | "birthLon"
    | "birthTz"
  > | null,
): NatalChart | null {
  if (!profile?.birthDate) return null;
  const parsed = parseIsoDate(profile.birthDate);
  if (!parsed) return null;

  const coords = resolveBirthCoords(profile);
  const timeKnown =
    !profile.birthTimeUnknown && !!profile.birthTime && /^\d{2}:\d{2}$/.test(profile.birthTime);
  const locationKnown = coords !== null;

  let hour = 12;
  let minute = 0;
  let tzHours = 0;
  if (timeKnown && profile.birthTime) {
    const [h, m] = profile.birthTime.split(":");
    hour = Number(h);
    minute = Number(m);
    tzHours = resolveHistoricalOffsetHours(
      profile.birthCity,
      profile.birthCountry,
      parsed.year,
      parsed.month,
      parsed.day,
      hour,
      minute,
      coords?.tz ?? 0,
    );
  } else if (coords) {
    tzHours = resolveHistoricalOffsetHours(
      profile.birthCity,
      profile.birthCountry,
      parsed.year,
      parsed.month,
      parsed.day,
      12,
      0,
      coords.tz,
    );
  }

  const utcMs =
    Date.UTC(parsed.year, parsed.month - 1, parsed.day, hour, minute) - tzHours * 3_600_000;
  const birthDateUtc = new Date(utcMs);

  // Check whether Moon changes signs during the local birth day when time is unknown.
  let moonSignUncertain = false;
  if (!timeKnown) {
    const localStartUtc = new Date(
      Date.UTC(parsed.year, parsed.month - 1, parsed.day, 0, 0) - tzHours * 3_600_000,
    );
    const localEndUtc = new Date(
      Date.UTC(parsed.year, parsed.month - 1, parsed.day, 23, 59) - tzHours * 3_600_000,
    );
    const moonStart = longitudeToAngle(eclipticLongitude(Astronomy.Body.Moon, localStartUtc)).sign
      .id;
    const moonEnd = longitudeToAngle(eclipticLongitude(Astronomy.Body.Moon, localEndUtc)).sign.id;
    moonSignUncertain = moonStart !== moonEnd;
  }

  const rawPlanets = calculateSkyPositions(birthDateUtc);

  let ascendant: AnglePoint | null = null;
  let midheaven: AnglePoint | null = null;
  let houses: HouseCusp[] | null = null;

  if (timeKnown && coords) {
    const angles = calculateAngles(birthDateUtc, coords.lat, coords.lon);
    ascendant = angles.ascendant;
    midheaven = angles.midheaven;
    houses = buildWholeSignHouses(ascendant.sign.id);
  }

  const planets: PlanetPosition[] = rawPlanets.map((p) => ({
    ...p,
    house: ascendant ? wholeSignHouseOf(p.sign.id, ascendant.sign.id) : null,
  }));

  const elements: Record<Element, number> = { fire: 0, earth: 0, air: 0, water: 0 };
  const modalities: Record<Modality, number> = { cardinal: 0, fixed: 0, mutable: 0 };
  for (const p of planets) {
    elements[p.sign.element] += 1;
    modalities[p.sign.modality] += 1;
  }
  if (ascendant) {
    elements[ascendant.sign.element] += 1;
    modalities[ascendant.sign.modality] += 1;
  }

  const dominantElement = (Object.entries(elements) as Array<[Element, number]>).sort(
    (a, b) => b[1] - a[1],
  )[0]![0];
  const dominantModality = (Object.entries(modalities) as Array<[Modality, number]>).sort(
    (a, b) => b[1] - a[1],
  )[0]![0];

  const aspects: NatalAspect[] = findAspectsBetween(planets, planets, true, 1);

  return {
    computedAtIso: new Date().toISOString(),
    dateUtc: birthDateUtc.toISOString(),
    timeKnown,
    locationKnown,
    coords: coords ? { ...coords, tz: tzHours } : null,
    moonSignUncertain,
    planets,
    sun: planets[0]!,
    moon: planets[1]!,
    ascendant,
    midheaven,
    houses,
    aspects,
    elements,
    modalities,
    dominantElement,
    dominantModality,
  };
}

/** Compares current real planetary positions against a natal chart. */
export function calculateCurrentTransits(
  chart: NatalChart,
  now: Date = new Date(),
): {
  sky: PlanetPosition[];
  aspects: TransitAspect[];
} {
  const sky = calculateSkyPositions(now);
  const raw = findAspectsBetween(sky, chart.planets, false, 0.7);
  const aspects: TransitAspect[] = raw.slice(0, 14).map((x) => ({
    transitPlanet: x.a,
    natalPlanet: x.b,
    type: x.type,
    orb: x.orb,
    symbol: x.symbol,
    harmony: x.harmony,
  }));
  return { sky, aspects };
}

/** Formats a concise real-chart summary for server-side Yıldızım AI grounding. */
export function serializeChartForAi(chart: NatalChart, locale: "tr" | "en"): string {
  const lines: string[] = [];
  const label = (l: L10n) => l[locale];
  const fmt = (p: PlanetPosition) =>
    `${label(p.name)}: ${label(p.sign.name)} ${formatDegree(p)}${p.retrograde ? " (Retro)" : ""}${p.house ? `, House ${p.house}` : ""}`;
  lines.push(chart.planets.map(fmt).join("\n"));
  if (chart.ascendant) {
    lines.push(
      `${locale === "tr" ? "Yükselen" : "Ascendant"}: ${label(chart.ascendant.sign.name)} ${formatDegree(chart.ascendant)}`,
    );
  } else {
    lines.push(
      locale === "tr"
        ? "Yükselen ve Evler: Doğum saati/konumu eksik olduğu için bilinmiyor (asla tahmin etme)."
        : "Ascendant & Houses: Unknown due to missing birth time/location (never guess).",
    );
  }
  if (chart.midheaven) {
    lines.push(
      `${locale === "tr" ? "Tepe Noktası (MC)" : "Midheaven (MC)"}: ${label(chart.midheaven.sign.name)} ${formatDegree(chart.midheaven)}`,
    );
  }
  if (chart.moonSignUncertain) {
    lines.push(
      locale === "tr"
        ? "Not: Doğum saati bilinmediği için Ay o gün burç değiştirmiş olabilir."
        : "Note: Moon changed signs on the birth date; exact Moon sign depends on birth time.",
    );
  }
  const modalityLabel: Record<Modality, L10n> = {
    cardinal: { tr: "Öncü", en: "Cardinal" },
    fixed: { tr: "Sabit", en: "Fixed" },
    mutable: { tr: "Değişken", en: "Mutable" },
  };
  lines.push(
    `${locale === "tr" ? "Element dağılımı" : "Elements"}: ${label(ELEMENT_NAMES.fire)}=${chart.elements.fire}, ${label(ELEMENT_NAMES.earth)}=${chart.elements.earth}, ${label(ELEMENT_NAMES.air)}=${chart.elements.air}, ${label(ELEMENT_NAMES.water)}=${chart.elements.water}`,
  );
  lines.push(
    `${locale === "tr" ? "Nitelik dağılımı" : "Modalities"}: ${label(modalityLabel.cardinal)}=${chart.modalities.cardinal}, ${label(modalityLabel.fixed)}=${chart.modalities.fixed}, ${label(modalityLabel.mutable)}=${chart.modalities.mutable}`,
  );
  const planetName = (id: PlanetId): string => {
    const meta = PLANET_META.find((m) => m.id === id);
    return meta ? label(meta.name) : id;
  };
  const { sky, aspects } = calculateCurrentTransits(chart);
  const skySummary = sky
    .slice(0, 7)
    .map(
      (p) => `${label(p.name)} ${label(p.sign.name)} ${formatDegree(p)}${p.retrograde ? " R" : ""}`,
    )
    .join(", ");
  lines.push(`${locale === "tr" ? "Güncel gökyüzü" : "Current sky"}: ${skySummary}`);
  if (aspects.length > 0) {
    const trList = aspects
      .slice(0, 6)
      .map(
        (a) =>
          `${planetName(a.transitPlanet)} ${a.symbol} natal ${planetName(a.natalPlanet)} (${a.orb}°)`,
      )
      .join("; ");
    lines.push(
      `${locale === "tr" ? "Aktif transit açıları" : "Active transit aspects"}: ${trList}`,
    );
  }
  return lines.join("\n");
}
