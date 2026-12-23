import { cn } from "@/lib/utils";

/** Draws the lit part of the Moon for a cycle fraction (0 new, 0.5 full). */
export function MoonDisc({ fraction, className }: { fraction: number; className?: string }) {
  const r = 40;
  const cx = 50;
  const cy = 50;
  const rx = (r * Math.abs(Math.cos(2 * Math.PI * fraction))).toFixed(2);
  const waxing = fraction < 0.5;
  const crescent = fraction < 0.25 || fraction > 0.75;
  // Outer limb on the lit side, then the terminator back to the top.
  const limbSweep = waxing ? 1 : 0;
  const terminatorSweep = waxing === crescent ? 0 : 1;
  const lit = `M ${cx} ${cy - r} A ${r} ${r} 0 0 ${limbSweep} ${cx} ${cy + r} A ${rx} ${r} 0 0 ${terminatorSweep} ${cx} ${cy - r} Z`;
  return (
    <svg viewBox="0 0 100 100" className={cn("size-24", className)} aria-hidden="true">
      <circle
        cx={cx}
        cy={cy}
        r={r + 6}
        fill="none"
        stroke="var(--gold)"
        strokeWidth="0.5"
        opacity="0.35"
        strokeDasharray="1 4"
      />
      <circle cx={cx} cy={cy} r={r} fill="var(--secondary)" stroke="var(--border)" />
      <path d={lit} fill="var(--gold-soft)" />
    </svg>
  );
}
