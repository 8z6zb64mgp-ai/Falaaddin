import { cn } from "@/lib/utils";

/**
 * Bespoke gold-line Major Arcana emblem illustration for tarot cards.
 * Uses geometric sacred motifs keyed by card id so every card looks distinct and crisp.
 */
export function TarotCardArt({
  cardId,
  numeral,
  reversed = false,
  className,
}: {
  cardId: string;
  numeral: string;
  reversed?: boolean;
  className?: string;
}) {
  const motif = () => {
    switch (cardId) {
      case "sun":
        return (
          <>
            <circle cx="40" cy="58" r="13" fill="none" stroke="currentColor" strokeWidth="1.4" />
            <circle cx="40" cy="58" r="5" fill="currentColor" opacity="0.85" />
            {Array.from({ length: 12 }, (_, i) => {
              const a = (i * Math.PI) / 6;
              return (
                <line
                  key={i}
                  x1={40 + Math.cos(a) * 16}
                  y1={58 + Math.sin(a) * 16}
                  x2={40 + Math.cos(a) * (i % 2 === 0 ? 25 : 21)}
                  y2={58 + Math.sin(a) * (i % 2 === 0 ? 25 : 21)}
                  stroke="currentColor"
                  strokeWidth="1.1"
                />
              );
            })}
          </>
        );
      case "moon":
        return (
          <>
            <path
              d="M46 37a20 20 0 1 0 0 38 15 15 0 1 1 0-38z"
              fill="currentColor"
              opacity="0.88"
            />
            <circle cx="24" cy="40" r="1.8" fill="currentColor" opacity="0.65" />
            <circle cx="56" cy="44" r="1.4" fill="currentColor" opacity="0.65" />
            <circle cx="54" cy="70" r="1.6" fill="currentColor" opacity="0.55" />
          </>
        );
      case "star":
        return (
          <>
            <path
              d="M40 28l4.5 22L66 56l-21.5 6L40 84l-4.5-22L14 56l21.5-6z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
            />
            <path
              d="M40 42l2.6 11.4L54 56l-11.4 2.6L40 70l-2.6-11.4L26 56l11.4-2.6z"
              fill="currentColor"
              opacity="0.85"
            />
            <circle cx="20" cy="36" r="1.6" fill="currentColor" opacity="0.6" />
            <circle cx="60" cy="36" r="1.6" fill="currentColor" opacity="0.6" />
          </>
        );
      case "wheel":
      case "world":
        return (
          <>
            <circle cx="40" cy="56" r="21" fill="none" stroke="currentColor" strokeWidth="1.2" />
            <circle
              cx="40"
              cy="56"
              r="12"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              opacity="0.7"
            />
            <line
              x1="40"
              y1="35"
              x2="40"
              y2="77"
              stroke="currentColor"
              strokeWidth="0.9"
              opacity="0.65"
            />
            <line
              x1="19"
              y1="56"
              x2="61"
              y2="56"
              stroke="currentColor"
              strokeWidth="0.9"
              opacity="0.65"
            />
            <circle cx="40" cy="56" r="3" fill="currentColor" />
          </>
        );
      case "lovers":
        return (
          <>
            <circle
              cx="32"
              cy="56"
              r="14"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              opacity="0.85"
            />
            <circle
              cx="48"
              cy="56"
              r="14"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              opacity="0.85"
            />
            <circle cx="40" cy="36" r="3" fill="currentColor" />
            <path d="M40 45l4 11-4 11-4-11z" fill="currentColor" opacity="0.6" />
          </>
        );
      case "tower":
        return (
          <>
            <rect
              x="29"
              y="42"
              width="22"
              height="36"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
            />
            <path d="M26 42l14-14 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" />
            <path d="M56 32l-10 12 6 2-8 14" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </>
        );
      case "hermit":
        return (
          <>
            <polygon
              points="40,30 55,76 25,76"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
            />
            <circle cx="40" cy="48" r="5" fill="currentColor" opacity="0.9" />
            <line x1="40" y1="34" x2="40" y2="41" stroke="currentColor" strokeWidth="1" />
          </>
        );
      default:
        return (
          <>
            <circle
              cx="40"
              cy="56"
              r="19"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              opacity="0.6"
            />
            <polygon
              points="40,33 58,56 40,79 22,56"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
            />
            <path
              d="M40 43l3.2 9.8L53 56l-9.8 3.2L40 69l-3.2-9.8L27 56l9.8-3.2z"
              fill="currentColor"
              opacity="0.85"
            />
          </>
        );
    }
  };

  return (
    <div
      className={cn(
        "relative grid aspect-[2/3] w-24 shrink-0 place-items-center overflow-hidden rounded-xl border border-gold/60 bg-gradient-to-b from-accent via-card to-background text-gold shadow-glow",
        className,
      )}
    >
      <svg
        viewBox="0 0 80 112"
        className={cn("size-full p-1 transition-transform duration-300", reversed && "rotate-180")}
        aria-hidden="true"
      >
        <rect
          x="4"
          y="4"
          width="72"
          height="104"
          rx="7"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.7"
          opacity="0.55"
        />
        <text
          x="40"
          y="20"
          textAnchor="middle"
          fontSize="11"
          fontFamily="Cormorant Garamond, Georgia, serif"
          fontWeight="600"
          fill="currentColor"
        >
          {numeral}
        </text>
        {motif()}
        <line
          x1="22"
          y1="92"
          x2="58"
          y2="92"
          stroke="currentColor"
          strokeWidth="0.7"
          opacity="0.45"
        />
        <circle cx="40" cy="98" r="1.8" fill="currentColor" opacity="0.7" />
      </svg>
    </div>
  );
}
