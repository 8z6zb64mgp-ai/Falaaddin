import type { Profile } from "@/lib/types";
import { calculateNatalChart, type NatalChart } from "./ephemeris";
import { sunSignFromIso, type Sign } from "./zodiac";

export {
  calculateNatalChart,
  calculateCurrentTransits,
  calculateSkyPositions,
  formatDegree,
  serializeChartForAi,
  type NatalChart,
  type PlanetPosition,
  type NatalAspect,
  type TransitAspect,
  type HouseCusp,
  type AnglePoint,
} from "./ephemeris";

/**
 * Why a chart value cannot be shown:
 * - needs_service: requires a verified ephemeris calculation backend (now built-in!).
 * - birth_time_unknown: depends on the exact birth time, which the user does not know.
 * - missing_birth_data: the profile has no birth date yet.
 */
export type Unavailable = "needs_service" | "birth_time_unknown" | "missing_birth_data";

export type Placement =
  | {
      status: "calculated";
      sign: Sign;
      degree: number;
      minute: number;
      retrograde?: boolean;
      uncertain?: boolean;
    }
  | { status: "date_based"; sign: Sign; nearBoundary: boolean }
  | { status: "unavailable"; reason: Unavailable };

export interface ChartSummary {
  sun: Placement;
  moon: Placement;
  ascendant: Placement;
  planets: "calculated" | Unavailable;
  houses: "calculated" | Unavailable;
  aspects: "calculated" | Unavailable;
  natalChart: NatalChart | null;
}

/** True: genuine ephemeris calculations run via astronomy-engine (VSOP87 / ELP2000). */
export const EPHEMERIS_CONFIGURED = true;

/**
 * Returns what can honestly be computed for a profile using the real ephemeris.
 * Time-dependent points (Ascendant, Midheaven, 12 houses) are NEVER derived
 * when birthTimeUnknown is true or birthTime is missing.
 */
export function chartSummary(
  profile: Partial<
    Pick<
      Profile,
      | "birthDate"
      | "birthTime"
      | "birthTimeUnknown"
      | "birthCity"
      | "birthCountry"
      | "birthLat"
      | "birthLon"
      | "birthTz"
    >
  > | null,
): ChartSummary {
  const sunInfo = sunSignFromIso(profile?.birthDate ?? null);
  if (!profile || !sunInfo || !profile.birthDate) {
    const reason: Unavailable = "missing_birth_data";
    const none: Placement = { status: "unavailable", reason };
    return {
      sun: none,
      moon: none,
      ascendant: none,
      planets: reason,
      houses: reason,
      aspects: reason,
      natalChart: null,
    };
  }

  const natalChart = calculateNatalChart({
    birthDate: profile.birthDate,
    birthTime: profile.birthTime ?? null,
    birthTimeUnknown: profile.birthTimeUnknown ?? false,
    birthCity: profile.birthCity ?? "",
    birthCountry: profile.birthCountry ?? "",
    birthLat: profile.birthLat ?? null,
    birthLon: profile.birthLon ?? null,
    birthTz: profile.birthTz ?? null,
  });

  if (!natalChart) {
    const reason: Unavailable = "missing_birth_data";
    const none: Placement = { status: "unavailable", reason };
    return {
      sun: none,
      moon: none,
      ascendant: none,
      planets: reason,
      houses: reason,
      aspects: reason,
      natalChart: null,
    };
  }

  const timeKnown = natalChart.timeKnown;
  const ascUnavailable: Unavailable = !timeKnown ? "birth_time_unknown" : "missing_birth_data";

  return {
    sun: {
      status: "calculated",
      sign: natalChart.sun.sign,
      degree: natalChart.sun.degree,
      minute: natalChart.sun.minute,
      retrograde: false,
    },
    moon: {
      status: "calculated",
      sign: natalChart.moon.sign,
      degree: natalChart.moon.degree,
      minute: natalChart.moon.minute,
      retrograde: false,
      uncertain: natalChart.moonSignUncertain,
    },
    ascendant: natalChart.ascendant
      ? {
          status: "calculated",
          sign: natalChart.ascendant.sign,
          degree: natalChart.ascendant.degree,
          minute: natalChart.ascendant.minute,
        }
      : { status: "unavailable", reason: ascUnavailable },
    planets: "calculated",
    houses: natalChart.houses ? "calculated" : ascUnavailable,
    aspects: "calculated",
    natalChart,
  };
}
