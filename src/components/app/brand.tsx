import { cn } from "@/lib/utils";

export function StarMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("size-10", className)} aria-hidden="true">
      <circle
        cx="32"
        cy="32"
        r="21"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        opacity="0.45"
      />
      <circle
        cx="32"
        cy="32"
        r="29"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.6"
        opacity="0.25"
        strokeDasharray="1 5"
      />
      <path
        d="M32 10l4.4 17.6L54 32l-17.6 4.4L32 54l-4.4-17.6L10 32l17.6-4.4z"
        fill="currentColor"
      />
      <circle cx="49" cy="15" r="1.8" fill="currentColor" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "font-display text-2xl font-semibold tracking-wide text-gold-gradient",
        className,
      )}
    >
      Yıldızım
    </span>
  );
}

/** Decorative orbit illustration for the welcome screen. */
export function Orbits({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 320" className={cn("text-gold", className)} aria-hidden="true">
      <defs>
        <radialGradient id="orb-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.35" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="160" cy="160" r="150" fill="url(#orb-glow)" />
      {[58, 92, 126, 150].map((r, i) => (
        <circle
          key={r}
          cx="160"
          cy="160"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={i === 3 ? 0.6 : 0.8}
          opacity={0.5 - i * 0.09}
          strokeDasharray={i % 2 ? "2 7" : undefined}
        />
      ))}
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * Math.PI) / 6;
        const x1 = (160 + Math.cos(a) * 126).toFixed(2);
        const y1 = (160 + Math.sin(a) * 126).toFixed(2);
        const x2 = (160 + Math.cos(a) * 150).toFixed(2);
        const y2 = (160 + Math.sin(a) * 150).toFixed(2);
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="currentColor"
            strokeWidth="0.6"
            opacity="0.4"
          />
        );
      })}
      <path d="M160 104l11 45 45 11-45 11-11 45-11-45-45-11 45-11z" fill="currentColor" />
      <circle cx="252" cy="160" r="5" fill="currentColor" className="animate-twinkle" />
      <circle cx="113" cy="80" r="3.5" fill="currentColor" opacity="0.8" />
      <circle
        cx="96"
        cy="222"
        r="2.5"
        fill="currentColor"
        opacity="0.7"
        className="animate-twinkle"
      />
      <circle cx="218" cy="252" r="2" fill="currentColor" opacity="0.6" />
    </svg>
  );
}
