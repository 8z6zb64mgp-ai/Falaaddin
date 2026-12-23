// Approximate Moon phase from the mean synodic month. Good to roughly ±1 day for
// phase dates; it is NOT an ephemeris and gives no sign, house or exact time.

const SYNODIC = 29.530588853;
/** Reference new moon: 2000-01-06 18:14 UTC. */
const REF_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const DAY = 86_400_000;

export type PhaseId =
  | "new"
  | "waxing_crescent"
  | "first_quarter"
  | "waxing_gibbous"
  | "full"
  | "waning_gibbous"
  | "last_quarter"
  | "waning_crescent";

export const PHASE_ORDER: readonly PhaseId[] = [
  "new",
  "waxing_crescent",
  "first_quarter",
  "waxing_gibbous",
  "full",
  "waning_gibbous",
  "last_quarter",
  "waning_crescent",
];

export interface MoonInfo {
  /** 0 = new, 0.5 = full, 1 = next new. */
  fraction: number;
  /** 0..1 lit part of the disc. */
  illumination: number;
  phase: PhaseId;
  waxing: boolean;
}

export function moonAt(date: Date): MoonInfo {
  const days = (date.getTime() - REF_NEW_MOON) / DAY;
  const fraction = (((days % SYNODIC) + SYNODIC) % SYNODIC) / SYNODIC;
  const illumination = (1 - Math.cos(2 * Math.PI * fraction)) / 2;
  const index = Math.floor(((fraction + 1 / 16) % 1) * 8);
  const phase = PHASE_ORDER[index] ?? "new";
  return { fraction, illumination, phase, waxing: fraction < 0.5 };
}

export interface UpcomingPhase {
  phase: "new" | "first_quarter" | "full" | "last_quarter";
  date: Date;
}

/** Next four principal phases after the given date (approximate dates). */
export function upcomingPhases(from: Date): UpcomingPhase[] {
  const names: UpcomingPhase["phase"][] = ["new", "first_quarter", "full", "last_quarter"];
  const days = (from.getTime() - REF_NEW_MOON) / DAY;
  const cycleStart = Math.floor(days / SYNODIC);
  const out: UpcomingPhase[] = [];
  for (let c = cycleStart; out.length < 4; c++) {
    names.forEach((phase, i) => {
      const t = REF_NEW_MOON + (c + i / 4) * SYNODIC * DAY;
      if (t > from.getTime() && out.length < 4) out.push({ phase, date: new Date(t) });
    });
  }
  return out;
}
