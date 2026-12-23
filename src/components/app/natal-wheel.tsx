import { formatDegree, type NatalChart, type PlanetPosition } from "@/lib/astro/ephemeris";
import { SIGNS } from "@/lib/astro/zodiac";
import { useI18n } from "@/lib/i18n";

interface PlacedPlanet {
  planet: PlanetPosition;
  displayAngle: number;
  radius: number;
}

/**
 * Interactive SVG natal chart wheel plotting real ecliptic longitudes,
 * Whole Sign house cusps (when birth time is known), ASC/MC axes, and aspect chords.
 */
export function NatalWheel({ chart }: { chart: NatalChart }) {
  const { pick } = useI18n();
  const cx = 170;
  const cy = 170;
  const outerR = 158;
  const signInnerR = 128;
  const houseR = 108;
  const aspectR = 68;

  // Rotate so Ascendant sits at the left horizon (180° SVG angle) when known;
  // otherwise keep 0° Aries at the left horizon.
  const ascOffset = chart.ascendant ? chart.ascendant.lon : 0;
  const toRad = (eclipticLon: number) => {
    const relative = (((eclipticLon - ascOffset) % 360) + 360) % 360;
    // Counter-clockwise zodiac direction starting from 9 o'clock (180°).
    return ((180 - relative) * Math.PI) / 180;
  };
  const pt = (eclipticLon: number, r: number) => {
    const rad = toRad(eclipticLon);
    return { x: cx + Math.cos(rad) * r, y: cy + Math.sin(rad) * r };
  };

  // De-overlap nearby planets radially so glyphs stay legible.
  const sorted = [...chart.planets].sort((a, b) => a.lon - b.lon);
  const placed: PlacedPlanet[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const planet = sorted[i]!;
    let tier = 0;
    for (let j = placed.length - 1; j >= 0; j--) {
      const prev = placed[j]!;
      let diff = Math.abs(planet.lon - prev.planet.lon);
      if (diff > 180) diff = 360 - diff;
      if (diff < 11) {
        tier = prev.radius === 94 ? 1 : prev.radius === 80 ? 2 : 0;
        break;
      }
    }
    const radius = tier === 0 ? 94 : tier === 1 ? 80 : 112;
    placed.push({ planet, displayAngle: planet.lon, radius });
  }

  const planetById = new Map(chart.planets.map((p) => [p.id, p]));

  return (
    <svg
      viewBox="0 0 340 340"
      className="mx-auto w-full max-w-[320px] select-none text-gold"
      role="img"
      aria-label="Natal birth chart wheel"
    >
      {/* Background subtle radial glow */}
      <defs>
        <radialGradient id="wheelGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="oklch(0.32 0.09 295 / 35%)" />
          <stop offset="100%" stopColor="transparent" />
        </radialGradient>
      </defs>
      <circle cx={cx} cy={cy} r={outerR} fill="url(#wheelGlow)" />

      {/* Outer rings */}
      <circle
        cx={cx}
        cy={cy}
        r={outerR}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        opacity="0.65"
      />
      <circle
        cx={cx}
        cy={cy}
        r={signInnerR}
        fill="none"
        stroke="currentColor"
        strokeWidth="0.9"
        opacity="0.5"
      />
      <circle
        cx={cx}
        cy={cy}
        r={houseR}
        fill="none"
        stroke="currentColor"
        strokeWidth="0.6"
        opacity="0.28"
        strokeDasharray="2 4"
      />
      <circle
        cx={cx}
        cy={cy}
        r={aspectR}
        fill="none"
        stroke="currentColor"
        strokeWidth="0.8"
        opacity="0.35"
      />

      {/* 12 Zodiac segments */}
      {SIGNS.map((s, i) => {
        const startLon = i * 30;
        const midLon = startLon + 15;
        const p1 = pt(startLon, signInnerR);
        const p2 = pt(startLon, outerR);
        const gp = pt(midLon, (signInnerR + outerR) / 2);
        return (
          <g key={s.id}>
            <line
              x1={p1.x.toFixed(1)}
              y1={p1.y.toFixed(1)}
              x2={p2.x.toFixed(1)}
              y2={p2.y.toFixed(1)}
              stroke="currentColor"
              strokeWidth="0.7"
              opacity="0.4"
            />
            <text
              x={gp.x.toFixed(1)}
              y={gp.y.toFixed(1)}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize="15"
              fill="currentColor"
              opacity="0.9"
            >
              <title>{pick(s.name)}</title>
              {s.glyph}
            </text>
          </g>
        );
      })}

      {/* Whole Sign House divisions (only when birth time & location known) */}
      {chart.houses
        ? chart.houses.map((h) => {
            const pIn = pt(h.cuspLon, aspectR);
            const pOut = pt(h.cuspLon, signInnerR);
            const numPos = pt(h.cuspLon + 15, aspectR + 8);
            return (
              <g key={h.house}>
                <line
                  x1={pIn.x.toFixed(1)}
                  y1={pIn.y.toFixed(1)}
                  x2={pOut.x.toFixed(1)}
                  y2={pOut.y.toFixed(1)}
                  stroke="currentColor"
                  strokeWidth={
                    h.house === 1 || h.house === 4 || h.house === 7 || h.house === 10
                      ? "1.1"
                      : "0.5"
                  }
                  opacity={
                    h.house === 1 || h.house === 4 || h.house === 7 || h.house === 10
                      ? "0.65"
                      : "0.28"
                  }
                />
                <text
                  x={numPos.x.toFixed(1)}
                  y={numPos.y.toFixed(1)}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize="7.5"
                  fill="currentColor"
                  opacity="0.55"
                >
                  {h.house}
                </text>
              </g>
            );
          })
        : null}

      {/* ASC & MC axis markers when known */}
      {chart.ascendant ? (
        <g>
          <line
            x1={pt(chart.ascendant.lon, aspectR).x.toFixed(1)}
            y1={pt(chart.ascendant.lon, aspectR).y.toFixed(1)}
            x2={pt(chart.ascendant.lon, outerR).x.toFixed(1)}
            y2={pt(chart.ascendant.lon, outerR).y.toFixed(1)}
            stroke="oklch(0.88 0.08 88)"
            strokeWidth="1.6"
          />
          <text
            x={(cx - outerR - 1).toFixed(1)}
            y={(cy - 8).toFixed(1)}
            fontSize="8"
            fontWeight="700"
            fill="oklch(0.92 0.06 88)"
          >
            ASC
          </text>
        </g>
      ) : null}

      {chart.midheaven ? (
        <line
          x1={pt(chart.midheaven.lon, aspectR).x.toFixed(1)}
          y1={pt(chart.midheaven.lon, aspectR).y.toFixed(1)}
          x2={pt(chart.midheaven.lon, signInnerR).x.toFixed(1)}
          y2={pt(chart.midheaven.lon, signInnerR).y.toFixed(1)}
          stroke="oklch(0.75 0.12 300)"
          strokeWidth="1.2"
          strokeDasharray="3 2"
        />
      ) : null}

      {/* Aspect chord lines inside inner circle */}
      {chart.aspects.slice(0, 22).map((asp, idx) => {
        const pa = planetById.get(asp.a);
        const pb = planetById.get(asp.b);
        if (!pa || !pb) return null;
        const p1 = pt(pa.lon, aspectR - 1);
        const p2 = pt(pb.lon, aspectR - 1);
        const stroke =
          asp.harmony === "harmonious"
            ? "oklch(0.78 0.11 165)"
            : asp.harmony === "dynamic"
              ? "oklch(0.72 0.14 25)"
              : "oklch(0.84 0.1 85)";
        return (
          <line
            key={`${asp.a}-${asp.b}-${idx}`}
            x1={p1.x.toFixed(1)}
            y1={p1.y.toFixed(1)}
            x2={p2.x.toFixed(1)}
            y2={p2.y.toFixed(1)}
            stroke={stroke}
            strokeWidth={asp.orb < 2 ? "1.2" : "0.7"}
            opacity={asp.orb < 3 ? "0.65" : "0.35"}
          />
        );
      })}

      {/* Planet tick marks & glyphs at real calculated longitudes */}
      {placed.map(({ planet, radius }) => {
        const tickA = pt(planet.lon, signInnerR - 4);
        const tickB = pt(planet.lon, signInnerR);
        const pos = pt(planet.lon, radius);
        return (
          <g key={planet.id}>
            <line
              x1={tickA.x.toFixed(1)}
              y1={tickA.y.toFixed(1)}
              x2={tickB.x.toFixed(1)}
              y2={tickB.y.toFixed(1)}
              stroke="oklch(0.92 0.06 88)"
              strokeWidth="1.2"
            />
            <text
              x={pos.x.toFixed(1)}
              y={pos.y.toFixed(1)}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize="13.5"
              fill={
                planet.id === "sun" || planet.id === "moon"
                  ? "oklch(0.96 0.04 88)"
                  : "oklch(0.84 0.09 85)"
              }
            >
              <title>
                {`${pick(planet.name)}: ${pick(planet.sign.name)} ${formatDegree(planet)}${planet.retrograde ? " (R)" : ""}`}
              </title>
              {planet.glyph}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
