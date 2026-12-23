import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * Swirling midnight-purple, misty indigo, and antique-gold cosmic smoke backdrop
 * crafted with GPU-composited radial gradients (zero external image dependencies).
 */
export function NebulaBackdrop({
  active = false,
  className,
}: {
  active?: boolean;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden rounded-3xl bg-[#0e081a]",
        className,
      )}
    >
      {/* Primary violet smoke plume */}
      <div
        className={cn(
          "absolute -left-1/4 -top-1/4 h-[85%] w-[95%] rounded-full blur-3xl animate-nebula-drift",
          active && "opacity-100",
        )}
        style={{
          background:
            "radial-gradient(circle at 40% 45%, rgba(145, 78, 198, 0.62) 0%, rgba(74, 34, 128, 0.34) 48%, transparent 74%)",
        }}
      />

      {/* Sage-teal / emerald cosmic wisp echoing serene aurora energy */}
      <div
        className="absolute -bottom-1/4 -right-1/5 h-[80%] w-[90%] rounded-full blur-3xl animate-nebula-drift"
        style={{
          animationDelay: "-7s",
          background:
            "radial-gradient(circle at 60% 55%, rgba(88, 156, 134, 0.42) 0%, rgba(44, 92, 98, 0.24) 45%, transparent 74%)",
        }}
      />

      {/* Antique-gold celestial mist swirl */}
      <div
        className="absolute left-1/2 top-1/2 h-[120%] w-[120%] -translate-x-1/2 -translate-y-1/2 blur-3xl animate-nebula-swirl"
        style={{
          background:
            "conic-gradient(from 40deg, transparent 0deg, rgba(224, 186, 108, 0.22) 70deg, transparent 150deg, rgba(132, 74, 192, 0.28) 230deg, transparent 310deg, rgba(96, 168, 146, 0.18) 340deg, transparent 360deg)",
        }}
      />

      {/* Deep twilight vignette for crisp WCAG text legibility */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 42%, rgba(14, 8, 26, 0.18) 0%, rgba(10, 6, 20, 0.72) 100%)",
        }}
      />

      {/* Subtle twinkling star dust */}
      <div className="starfield absolute inset-0 opacity-75" />
    </div>
  );
}

/**
 * Luminous celestial crystal sphere emblem for Yıldızım AI ("Küre").
 */
export function OracleOrb({
  size = "md",
  thinking = false,
  className,
}: {
  size?: "sm" | "md" | "lg";
  thinking?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const coreId = `oracle-core-${uid}`;
  const sheenId = `oracle-sheen-${uid}`;
  const dims = size === "sm" ? "size-8" : size === "lg" ? "size-28" : "size-16";

  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative inline-grid shrink-0 place-items-center rounded-full",
        dims,
        thinking && "animate-orb-breathe",
        className,
      )}
    >
      {/* Outer soft halo */}
      <span
        className={cn(
          "absolute inset-[-20%] rounded-full blur-md transition-opacity duration-500",
          thinking ? "opacity-95" : "opacity-60",
        )}
        style={{
          background:
            "radial-gradient(circle, rgba(228, 192, 114, 0.42) 0%, rgba(140, 82, 198, 0.3) 45%, transparent 72%)",
        }}
      />
      {/* Glass sphere body */}
      <svg viewBox="0 0 100 100" className="relative size-full overflow-visible">
        <defs>
          <radialGradient id={coreId} cx="38%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#fdf1cf" stopOpacity="0.95" />
            <stop offset="28%" stopColor="#cbb2ee" stopOpacity="0.82" />
            <stop offset="62%" stopColor="#583082" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#140c24" stopOpacity="1" />
          </radialGradient>
          <radialGradient id={sheenId} cx="50%" cy="85%" r="48%">
            <stop offset="0%" stopColor="#6ebca6" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#6ebca6" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="44" fill={`url(#${coreId})`} />
        <circle cx="50" cy="50" r="44" fill={`url(#${sheenId})`} />
        <circle
          cx="50"
          cy="50"
          r="44"
          fill="none"
          stroke="#e4c27c"
          strokeOpacity="0.6"
          strokeWidth="1.4"
        />
        {/* Inner delicate orbital arc */}
        <ellipse
          cx="50"
          cy="50"
          rx="32"
          ry="13"
          fill="none"
          stroke="#f5e2b5"
          strokeOpacity="0.4"
          strokeWidth="0.9"
          transform="rotate(-24 50 50)"
        />
        {/* Central four-point starlight */}
        <path
          d="M50 30l3.2 16.8L70 50l-16.8 3.2L50 70l-3.2-16.8L30 50l16.8-3.2z"
          fill="#fdf1cf"
          opacity="0.9"
        />
        {/* Specular reflection */}
        <ellipse
          cx="35"
          cy="28"
          rx="10"
          ry="5.5"
          fill="#ffffff"
          opacity="0.34"
          transform="rotate(-32 35 28)"
        />
      </svg>
    </span>
  );
}

/**
 * Original bespoke SVG portrait avatar for Nihan, Yıldızım's calm dream guide.
 * Styled in the app's midnight-purple and antique-gold celestial palette.
 */
export function DreamGuideAvatar({
  size = "md",
  className,
}: {
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const bgId = `nihan-bg-${uid}`;
  const cloakId = `nihan-cloak-${uid}`;
  const goldId = `nihan-gold-${uid}`;
  const dims = size === "sm" ? "size-8" : size === "lg" ? "size-14" : "size-11";

  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full border border-gold/55 bg-[#1b112d] shadow-glow",
        dims,
        className,
      )}
    >
      <svg viewBox="0 0 80 80" className="size-full">
        <defs>
          <radialGradient id={bgId} cx="50%" cy="30%" r="75%">
            <stop offset="0%" stopColor="#462869" />
            <stop offset="100%" stopColor="#140c24" />
          </radialGradient>
          <linearGradient id={cloakId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3c225a" />
            <stop offset="100%" stopColor="#1f1233" />
          </linearGradient>
          <linearGradient id={goldId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f4dfb0" />
            <stop offset="100%" stopColor="#c49b4e" />
          </linearGradient>
        </defs>

        {/* Backdrop sky */}
        <rect width="80" height="80" fill={`url(#${bgId})`} />

        {/* Subtle crescent halo behind head */}
        <path
          d="M44 13a18 18 0 1 0 0 36 14 14 0 1 1 0-36z"
          fill={`url(#${goldId})`}
          opacity="0.32"
        />
        <circle cx="22" cy="19" r="1.4" fill="#f7e8c4" opacity="0.85" />
        <circle cx="60" cy="24" r="1.2" fill="#f7e8c4" opacity="0.7" />
        <circle cx="57" cy="14" r="0.9" fill="#f7e8c4" opacity="0.6" />

        {/* Draped hooded shawl */}
        <path
          d="M12 80c2-18 12-30 28-30s26 12 28 30H12z"
          fill={`url(#${cloakId})`}
          stroke={`url(#${goldId})`}
          strokeWidth="1.2"
          strokeOpacity="0.6"
        />
        <path
          d="M21 56c0-17 8-34 19-34s19 17 19 34c-3-4-8-6-19-6s-16 2-19 6z"
          fill="#2e1848"
          stroke={`url(#${goldId})`}
          strokeWidth="1"
          strokeOpacity="0.55"
        />

        {/* Warm serene face silhouette */}
        <ellipse cx="40" cy="40" rx="10.5" ry="12.5" fill="#e6c3a4" />

        {/* Hair parting frame */}
        <path d="M29 39c0-9 5-14 11-14s11 5 11 14c-2-5-6-8-11-8s-9 3-11 8z" fill="#22122e" />

        {/* Gentle gold bindi / star dot on forehead */}
        <circle cx="40" cy="34.5" r="1.2" fill={`url(#${goldId})`} />

        {/* Calm closed/soft smile eyes */}
        <path
          d="M34.2 39.5c1.1-1.1 2.7-1.1 3.8 0"
          fill="none"
          stroke="#2a1636"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path
          d="M42 39.5c1.1-1.1 2.7-1.1 3.8 0"
          fill="none"
          stroke="#2a1636"
          strokeWidth="1.2"
          strokeLinecap="round"
        />

        {/* Soft serene smile */}
        <path
          d="M37.2 46c1.6 1.2 4 1.2 5.6 0"
          fill="none"
          stroke="#9d6b57"
          strokeWidth="1.1"
          strokeLinecap="round"
        />

        {/* Delicate crescent pendant on cloak */}
        <path d="M40 57a4 4 0 1 0 3.2 6.4 3.2 3.2 0 1 1-3.2-6.4z" fill={`url(#${goldId})`} />
      </svg>
    </span>
  );
}
