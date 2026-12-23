export type StoryFormat = "story" | "square";
export type StoryTheme = "midnight" | "velvet" | "gold";

export interface StoryTextBundle {
  brandName: string;
  tagline: string;
  bigThreeLabel: string;
  sunLabel: string;
  moonLabel: string;
  ascLabel: string;
  timeUnknownShort: string;
  elementsLabel: string;
  upright: string;
  reversed: string;
  reflectionLabel: string;
  dailyEnergyLabel: string;
  focusHoursLabel: string;
  compatibilityLabel: string;
  dreamLabel: string;
  skyLabel: string;
  illuminationLabel: (pct: number) => string;
  retroCountLabel: (count: number) => string;
  disclaimerShort: string;
}

export type StoryCardData =
  | {
      kind: "big_three";
      dateLabel: string;
      displayName?: string | undefined;
      showName: boolean;
      sun: { glyph: string; name: string; degree: string };
      moon: { glyph: string; name: string; degree: string };
      asc: { glyph: string; name: string; degree: string } | null;
      elements: Array<{ label: string; pct: number }>;
      cityLine?: string | undefined;
    }
  | {
      kind: "tarot";
      dateLabel: string;
      topicLabel: string;
      positionLabel: string;
      cardId: string;
      numeral: string;
      cardName: string;
      reversed: boolean;
      meaning: string;
      question: string;
    }
  | {
      kind: "daily";
      dateLabel: string;
      signLine?: string | undefined;
      moonFraction: number;
      moonSign: string;
      moonGlyph: string;
      sunSign: string;
      sunGlyph: string;
      motivation: string;
      luckyHours: string;
    }
  | {
      kind: "compatibility";
      dateLabel: string;
      a: { glyph: string; name: string; element: string };
      b: { glyph: string; name: string; element: string };
      harmonyTitle: string;
      harmonyBody: string;
    }
  | {
      kind: "dream";
      dateLabel: string;
      symbolName: string;
      symbolMeaning: string;
      themes: string[];
      question: string;
    }
  | {
      kind: "sky";
      dateLabel: string;
      moonPhaseLabel: string;
      moonFraction: number;
      illuminationPct: number;
      moonSign: string;
      moonGlyph: string;
      sunSign: string;
      sunGlyph: string;
      sunDegree: string;
      retroNames: string[];
      phaseMeaning: string;
    };

interface Palette {
  bgTop: string;
  bgBottom: string;
  glowA: string;
  glowB: string;
  cardBg: string;
  cardBorder: string;
  accent: string;
  accentSoft: string;
  ink: string;
  muted: string;
  star: string;
  discBg: string;
  discLit: string;
  discShadow: string;
}

const PALETTES: Record<StoryTheme, Palette> = {
  midnight: {
    bgTop: "#140e24",
    bgBottom: "#090612",
    glowA: "rgba(136, 98, 210, 0.34)",
    glowB: "rgba(218, 184, 108, 0.16)",
    cardBg: "rgba(255, 255, 255, 0.04)",
    cardBorder: "rgba(220, 188, 118, 0.32)",
    accent: "#dfbd72",
    accentSoft: "#f1ddb0",
    ink: "#f7f3ea",
    muted: "#b7aec9",
    star: "rgba(247, 234, 198, 0.85)",
    discBg: "#1b142d",
    discLit: "#eed49a",
    discShadow: "#0c0818",
  },
  velvet: {
    bgTop: "#251133",
    bgBottom: "#0f0719",
    glowA: "rgba(182, 104, 216, 0.34)",
    glowB: "rgba(232, 195, 132, 0.15)",
    cardBg: "rgba(255, 255, 255, 0.045)",
    cardBorder: "rgba(230, 195, 140, 0.3)",
    accent: "#e6c38c",
    accentSoft: "#f7e6c4",
    ink: "#faf5f0",
    muted: "#c9b8d9",
    star: "rgba(255, 240, 214, 0.8)",
    discBg: "#251333",
    discLit: "#f3dcae",
    discShadow: "#11081c",
  },
  gold: {
    bgTop: "#261d14",
    bgBottom: "#100c08",
    glowA: "rgba(218, 178, 96, 0.32)",
    glowB: "rgba(128, 96, 56, 0.22)",
    cardBg: "rgba(255, 245, 224, 0.045)",
    cardBorder: "rgba(230, 192, 116, 0.42)",
    accent: "#ecc97b",
    accentSoft: "#f9e8c1",
    ink: "#fdf8ee",
    muted: "#ccbca1",
    star: "rgba(255, 242, 200, 0.88)",
    discBg: "#241b12",
    discLit: "#f5dc9f",
    discShadow: "#110c07",
  },
};

const DISPLAY_FONT = '"Cormorant Garamond", Georgia, "Times New Roman", serif';
const BODY_FONT = '"Manrope", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

function seedFromString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 4,
): string[] {
  const words = text.replace(/\s+/g, " ").trim().split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (!word) continue;
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  const usedWords = lines.join(" ").split(" ").filter(Boolean).length;
  if (usedWords < words.filter(Boolean).length && lines.length > 0) {
    let last = lines[lines.length - 1] ?? "";
    while (last.length > 3 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1).trimEnd();
    }
    lines[lines.length - 1] = `${last}…`;
  }
  return lines;
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  color: string,
  alpha = 1,
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4 - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawMoonDisc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  fraction: number,
  pal: Palette,
) {
  ctx.save();
  // Soft outer halo
  const halo = ctx.createRadialGradient(cx, cy, r * 0.6, cx, cy, r * 1.9);
  halo.addColorStop(0, "rgba(238, 212, 154, 0.25)");
  halo.addColorStop(1, "rgba(238, 212, 154, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.9, 0, Math.PI * 2);
  ctx.fill();

  // Base dark sphere
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = pal.discShadow;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  // Illuminated phase approximation matching MoonDisc SVG
  const f = ((fraction % 1) + 1) % 1;
  ctx.fillStyle = pal.discLit;
  ctx.beginPath();
  const waxing = f <= 0.5;
  const rx = Math.abs(Math.cos(f * Math.PI * 2)) * r;

  if (waxing) {
    ctx.arc(cx, cy, r, -Math.PI / 2, Math.PI / 2, false);
    if (f < 0.25) {
      ctx.ellipse(cx, cy, rx, r, 0, Math.PI / 2, -Math.PI / 2, true);
    } else {
      ctx.ellipse(cx, cy, rx, r, 0, Math.PI / 2, -Math.PI / 2, false);
    }
  } else {
    ctx.arc(cx, cy, r, Math.PI / 2, -Math.PI / 2, false);
    if (f < 0.75) {
      ctx.ellipse(cx, cy, rx, r, 0, -Math.PI / 2, Math.PI / 2, false);
    } else {
      ctx.ellipse(cx, cy, rx, r, 0, -Math.PI / 2, Math.PI / 2, true);
    }
  }
  ctx.closePath();
  ctx.fill();

  // Subtle rim highlight
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = pal.accent;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawTarotFrame(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  cardId: string,
  numeral: string,
  reversed: boolean,
  pal: Palette,
) {
  ctx.save();
  ctx.translate(cx, cy);

  // Outer card body
  drawRoundedRect(ctx, -w / 2, -h / 2, w, h, 26);
  const cardGrad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  cardGrad.addColorStop(0, "rgba(255,255,255,0.08)");
  cardGrad.addColorStop(0.5, "rgba(20,14,36,0.6)");
  cardGrad.addColorStop(1, "rgba(8,5,16,0.85)");
  ctx.fillStyle = cardGrad;
  ctx.fill();
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  if (reversed) {
    ctx.rotate(Math.PI);
  }

  // Inner hairline frame
  drawRoundedRect(ctx, -w / 2 + 16, -h / 2 + 16, w - 32, h - 32, 18);
  ctx.strokeStyle = pal.cardBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Numeral at top
  ctx.fillStyle = pal.accent;
  ctx.font = `600 ${Math.round(w * 0.14)}px ${DISPLAY_FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(numeral, 0, -h * 0.34);

  // Central sacred motif
  ctx.strokeStyle = pal.accent;
  ctx.fillStyle = pal.accent;
  ctx.lineWidth = 2.2;
  const s = w * 0.28;

  switch (cardId) {
    case "sun": {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.68, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.26, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        const r1 = s * 0.85;
        const r2 = i % 2 === 0 ? s * 1.32 : s * 1.08;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
        ctx.stroke();
      }
      break;
    }
    case "moon": {
      if (typeof document !== "undefined") {
        const size = Math.ceil(s * 2.2);
        const off = document.createElement("canvas");
        off.width = size;
        off.height = size;
        const octx = off.getContext("2d");
        if (octx) {
          octx.translate(size / 2, size / 2);
          octx.fillStyle = pal.accent;
          octx.beginPath();
          octx.arc(0, 0, s * 0.85, 0, Math.PI * 2);
          octx.fill();
          octx.globalCompositeOperation = "destination-out";
          octx.beginPath();
          octx.arc(s * 0.42, -s * 0.12, s * 0.72, 0, Math.PI * 2);
          octx.fill();
          ctx.drawImage(off, -size / 2, -size / 2);
        }
      }
      drawFourPointStar(ctx, -s * 0.75, -s * 0.68, 9, 2.5, pal.accentSoft, 0.85);
      drawFourPointStar(ctx, s * 0.65, -s * 0.42, 7, 2, pal.accentSoft, 0.75);
      drawFourPointStar(ctx, s * 0.55, s * 0.75, 6, 1.8, pal.accentSoft, 0.65);
      break;
    }
    case "star": {
      drawFourPointStar(ctx, 0, 0, s * 1.25, s * 0.28, pal.accent, 0.9);
      drawFourPointStar(ctx, -s * 0.95, -s * 0.9, 8, 2, pal.accentSoft, 0.75);
      drawFourPointStar(ctx, s * 0.9, -s * 0.85, 8, 2, pal.accentSoft, 0.75);
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.92, 0, Math.PI * 2);
      ctx.globalAlpha = 0.45;
      ctx.stroke();
      ctx.globalAlpha = 1;
      break;
    }
    case "lovers": {
      ctx.beginPath();
      ctx.arc(-s * 0.42, 0, s * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(s * 0.42, 0, s * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      drawFourPointStar(ctx, 0, -s * 0.95, 11, 3, pal.accentSoft, 0.95);
      break;
    }
    case "wheel":
    case "world": {
      ctx.beginPath();
      ctx.arc(0, 0, s * 1.05, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.58, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.05);
      ctx.lineTo(0, s * 1.05);
      ctx.moveTo(-s * 1.05, 0);
      ctx.lineTo(s * 1.05, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.16, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "tower": {
      ctx.strokeRect(-s * 0.56, -s * 0.45, s * 1.12, s * 1.55);
      ctx.beginPath();
      ctx.moveTo(-s * 0.72, -s * 0.45);
      ctx.lineTo(0, -s * 1.12);
      ctx.lineTo(s * 0.72, -s * 0.45);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s * 0.85, -s * 1.1);
      ctx.lineTo(s * 0.2, -s * 0.4);
      ctx.lineTo(s * 0.5, -s * 0.32);
      ctx.lineTo(0, s * 0.38);
      ctx.stroke();
      break;
    }
    case "hermit": {
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.12);
      ctx.lineTo(s * 0.86, s * 0.92);
      ctx.lineTo(-s * 0.86, s * 0.92);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -s * 0.18, s * 0.25, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    default: {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.98, 0, Math.PI * 2);
      ctx.globalAlpha = 0.55;
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.15);
      ctx.lineTo(s * 0.92, 0);
      ctx.lineTo(0, s * 1.15);
      ctx.lineTo(-s * 0.92, 0);
      ctx.closePath();
      ctx.stroke();
      drawFourPointStar(ctx, 0, 0, s * 0.55, s * 0.18, pal.accent, 0.92);
      break;
    }
  }

  // Bottom divider dot
  ctx.strokeStyle = pal.cardBorder;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-w * 0.24, h * 0.31);
  ctx.lineTo(w * 0.24, h * 0.31);
  ctx.stroke();
  ctx.fillStyle = pal.accent;
  ctx.beginPath();
  ctx.arc(0, h * 0.365, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  pal: Palette,
  seedKey: string,
) {
  // Base vertical gradient
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, pal.bgTop);
  bg.addColorStop(1, pal.bgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Ambient glows
  const g1 = ctx.createRadialGradient(w * 0.5, h * 0.14, 0, w * 0.5, h * 0.14, w * 0.9);
  g1.addColorStop(0, pal.glowA);
  g1.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, w, h);

  const g2 = ctx.createRadialGradient(w * 0.85, h * 0.88, 0, w * 0.85, h * 0.88, w * 0.72);
  g2.addColorStop(0, pal.glowB);
  g2.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, w, h);

  // Deterministic celestial starfield
  const rng = mulberry32(seedFromString(seedKey));
  const starCount = h > w ? 70 : 48;
  for (let i = 0; i < starCount; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = 0.8 + rng() * 2.1;
    const alpha = 0.18 + rng() * 0.62;
    ctx.fillStyle = pal.star;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Delicate orbit rings behind center
  ctx.save();
  ctx.strokeStyle = pal.accent;
  ctx.globalAlpha = 0.1;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(w / 2, h * 0.44, Math.min(w, h) * 0.42, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([4, 14]);
  ctx.beginPath();
  ctx.arc(w / 2, h * 0.44, Math.min(w, h) * 0.49, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Outer celestial frame
  const m = h > w ? 48 : 38;
  drawRoundedRect(ctx, m, m, w - m * 2, h - m * 2, 34);
  ctx.strokeStyle = pal.cardBorder;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Subtle corner star accents
  drawFourPointStar(ctx, m + 34, m + 34, 8, 2.2, pal.accent, 0.72);
  drawFourPointStar(ctx, w - m - 34, m + 34, 8, 2.2, pal.accent, 0.72);
  drawFourPointStar(ctx, m + 34, h - m - 34, 8, 2.2, pal.accent, 0.55);
  drawFourPointStar(ctx, w - m - 34, h - m - 34, 8, 2.2, pal.accent, 0.55);
}

function drawHeaderAndFooter(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  kicker: string,
  dateLabel: string,
  pal: Palette,
  labels: StoryTextBundle,
  locale: "tr" | "en",
) {
  const isStory = h > w;
  const topY = isStory ? 136 : 92;

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Quiet unboxed kicker
  ctx.fillStyle = pal.accent;
  ctx.font = `600 ${isStory ? 26 : 21}px ${BODY_FONT}`;
  ctx.fillText(kicker.toLocaleUpperCase(locale === "tr" ? "tr-TR" : "en-US"), w / 2, topY);

  ctx.fillStyle = pal.muted;
  ctx.font = `500 ${isStory ? 24 : 19}px ${BODY_FONT}`;
  ctx.fillText(dateLabel, w / 2, topY + (isStory ? 44 : 34));

  // Fine hairline divider
  const lineY = topY + (isStory ? 84 : 62);
  ctx.strokeStyle = pal.cardBorder;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 120, lineY);
  ctx.lineTo(w / 2 + 120, lineY);
  ctx.stroke();

  // Brand footer
  const footY = h - (isStory ? 132 : 90);
  drawFourPointStar(ctx, w / 2 - 108, footY - 12, 13, 3.6, pal.accent, 0.95);
  ctx.fillStyle = pal.accentSoft;
  ctx.font = `600 ${isStory ? 46 : 36}px ${DISPLAY_FONT}`;
  ctx.fillText(labels.brandName, w / 2 + 10, footY - 10);

  ctx.fillStyle = pal.muted;
  ctx.font = `500 ${isStory ? 22 : 18}px ${BODY_FONT}`;
  ctx.fillText(labels.tagline, w / 2, footY + (isStory ? 38 : 29));
}

export async function renderStoryCardCanvas(
  canvas: HTMLCanvasElement,
  data: StoryCardData,
  labels: StoryTextBundle,
  options: { format: StoryFormat; theme: StoryTheme; locale?: "tr" | "en" },
): Promise<void> {
  const w = 1080;
  const h = options.format === "story" ? 1920 : 1080;
  canvas.width = w;
  canvas.height = h;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  if (typeof document !== "undefined" && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Fallback fonts remain usable if webfont loading is blocked
    }
  }

  const isStory = options.format === "story";
  const pal = PALETTES[options.theme];
  const seedKey = `${data.kind}-${data.dateLabel}-${options.theme}-${options.format}`;

  drawBackdrop(ctx, w, h, pal, seedKey);

  const kicker =
    data.kind === "big_three"
      ? labels.bigThreeLabel
      : data.kind === "tarot"
        ? data.topicLabel
        : data.kind === "daily"
          ? labels.dailyEnergyLabel
          : data.kind === "compatibility"
            ? labels.compatibilityLabel
            : data.kind === "dream"
              ? labels.dreamLabel
              : labels.skyLabel;

  drawHeaderAndFooter(ctx, w, h, kicker, data.dateLabel, pal, labels, options.locale ?? "tr");

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (data.kind === "big_three") {
    const titleY = isStory ? 355 : 235;
    if (data.showName && data.displayName) {
      ctx.fillStyle = pal.ink;
      ctx.font = `600 ${isStory ? 74 : 54}px ${DISPLAY_FONT}`;
      ctx.fillText(data.displayName, w / 2, titleY);
    } else {
      ctx.fillStyle = pal.ink;
      ctx.font = `600 ${isStory ? 66 : 48}px ${DISPLAY_FONT}`;
      ctx.fillText(labels.bigThreeLabel, w / 2, titleY);
    }

    if (data.cityLine) {
      ctx.fillStyle = pal.muted;
      ctx.font = `500 ${isStory ? 26 : 20}px ${BODY_FONT}`;
      ctx.fillText(data.cityLine, w / 2, titleY + (isStory ? 56 : 40));
    }

    const trio = [
      { label: labels.sunLabel, item: data.sun },
      { label: labels.moonLabel, item: data.moon },
      {
        label: labels.ascLabel,
        item: data.asc ?? { glyph: "—", name: labels.timeUnknownShort, degree: "" },
      },
    ];

    const colW = isStory ? 276 : 268;
    const gap = 26;
    const totalW = colW * 3 + gap * 2;
    const startX = (w - totalW) / 2;
    const cardY = isStory ? 510 : 320;
    const cardH = isStory ? 560 : 350;

    trio.forEach((entry, i) => {
      const x = startX + i * (colW + gap);
      const cx = x + colW / 2;

      drawRoundedRect(ctx, x, cardY, colW, cardH, 32);
      ctx.fillStyle = pal.cardBg;
      ctx.fill();
      ctx.strokeStyle = pal.cardBorder;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = pal.accent;
      ctx.font = `600 ${isStory ? 26 : 20}px ${BODY_FONT}`;
      ctx.fillText(entry.label, cx, cardY + (isStory ? 74 : 48));

      // Emblem circle
      const circleY = cardY + (isStory ? 236 : 148);
      const cr = isStory ? 84 : 58;
      ctx.fillStyle = "rgba(223, 189, 114, 0.12)";
      ctx.beginPath();
      ctx.arc(cx, circleY, cr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.accent;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.globalAlpha = 1;

      ctx.fillStyle = pal.accentSoft;
      ctx.font = `500 ${isStory ? 96 : 66}px ${DISPLAY_FONT}`;
      ctx.fillText(entry.item.glyph, cx, circleY + 4);

      // Sign name
      ctx.fillStyle = pal.ink;
      const isMissing = !entry.item.degree;
      ctx.font = `600 ${isStory ? (isMissing ? 30 : 48) : isMissing ? 24 : 36}px ${DISPLAY_FONT}`;
      const nameLines = wrapText(ctx, entry.item.name, colW - 32, 2);
      nameLines.forEach((line, li) => {
        ctx.fillText(line, cx, cardY + (isStory ? 402 : 248) + li * (isStory ? 38 : 28));
      });

      if (entry.item.degree) {
        ctx.fillStyle = pal.muted;
        ctx.font = `500 ${isStory ? 26 : 20}px ${BODY_FONT}`;
        ctx.fillText(entry.item.degree, cx, cardY + (isStory ? 482 : 302));
      }
    });

    // Element distribution bar card
    if (data.elements.length > 0) {
      const boxX = 112;
      const boxW = w - 224;
      const boxY = isStory ? 1165 : 716;
      const boxH = isStory ? 400 : 185;

      drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 32);
      ctx.fillStyle = pal.cardBg;
      ctx.fill();
      ctx.strokeStyle = pal.cardBorder;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = pal.accent;
      ctx.font = `600 ${isStory ? 26 : 20}px ${BODY_FONT}`;
      ctx.fillText(labels.elementsLabel, w / 2, boxY + (isStory ? 58 : 38));

      if (isStory) {
        data.elements.forEach((el, idx) => {
          const rowY = boxY + 130 + idx * 62;
          ctx.textAlign = "left";
          ctx.fillStyle = pal.ink;
          ctx.font = `500 28px ${BODY_FONT}`;
          ctx.fillText(el.label, boxX + 54, rowY);

          ctx.textAlign = "right";
          ctx.fillStyle = pal.muted;
          ctx.font = `500 26px ${BODY_FONT}`;
          ctx.fillText(`${el.pct}%`, boxX + boxW - 54, rowY);

          const barX = boxX + 54;
          const barW = boxW - 108;
          const barY = rowY + 22;
          drawRoundedRect(ctx, barX, barY, barW, 12, 6);
          ctx.fillStyle = "rgba(255,255,255,0.1)";
          ctx.fill();

          const fillW = Math.max(14, (barW * Math.min(100, el.pct)) / 100);
          drawRoundedRect(ctx, barX, barY, fillW, 12, 6);
          ctx.fillStyle = pal.accent;
          ctx.fill();
        });
      } else {
        ctx.textAlign = "center";
        const cellW = (boxW - 60) / data.elements.length;
        data.elements.forEach((el, idx) => {
          const cx = boxX + 30 + cellW * idx + cellW / 2;
          ctx.fillStyle = pal.accentSoft;
          ctx.font = `600 40px ${DISPLAY_FONT}`;
          ctx.fillText(`${el.pct}%`, cx, boxY + 98);
          ctx.fillStyle = pal.muted;
          ctx.font = `500 20px ${BODY_FONT}`;
          ctx.fillText(el.label, cx, boxY + 140);
        });
      }
      ctx.textAlign = "center";
    }
  } else if (data.kind === "tarot") {
    const artW = isStory ? 330 : 210;
    const artH = Math.round(artW * 1.44);
    const artY = isStory ? 570 : 418;
    drawTarotFrame(ctx, w / 2, artY, artW, artH, data.cardId, data.numeral, data.reversed, pal);

    const posY = artY + artH / 2 + (isStory ? 72 : 42);
    ctx.fillStyle = pal.accent;
    ctx.font = `600 ${isStory ? 26 : 19}px ${BODY_FONT}`;
    ctx.fillText(
      `${data.positionLabel}  ·  ${data.reversed ? labels.reversed : labels.upright}`,
      w / 2,
      posY,
    );

    ctx.fillStyle = pal.ink;
    ctx.font = `600 ${isStory ? 84 : 58}px ${DISPLAY_FONT}`;
    ctx.fillText(data.cardName, w / 2, posY + (isStory ? 82 : 54));

    ctx.fillStyle = pal.ink;
    ctx.globalAlpha = 0.88;
    ctx.font = `400 ${isStory ? 32 : 22}px ${BODY_FONT}`;
    const meaningLines = wrapText(ctx, data.meaning, w - 210, isStory ? 5 : 2);
    let cursorY = posY + (isStory ? 174 : 112);
    meaningLines.forEach((line) => {
      ctx.fillText(line, w / 2, cursorY);
      cursorY += isStory ? 48 : 30;
    });
    ctx.globalAlpha = 1;

    if (isStory) {
      const qBoxY = Math.max(cursorY + 34, 1290);
      const qBoxH = 260;
      drawRoundedRect(ctx, 118, qBoxY, w - 236, qBoxH, 32);
      ctx.fillStyle = pal.cardBg;
      ctx.fill();
      ctx.strokeStyle = pal.cardBorder;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = pal.accent;
      ctx.font = `600 24px ${BODY_FONT}`;
      ctx.fillText(labels.reflectionLabel, w / 2, qBoxY + 58);

      ctx.fillStyle = pal.accentSoft;
      ctx.font = `italic 500 44px ${DISPLAY_FONT}`;
      const qLines = wrapText(ctx, `“${data.question}”`, w - 320, 3);
      qLines.forEach((line, i) => {
        ctx.fillText(line, w / 2, qBoxY + 128 + i * 52);
      });
    }
  } else if (data.kind === "daily") {
    const discY = isStory ? 470 : 340;
    drawMoonDisc(ctx, w / 2, discY, isStory ? 108 : 74, data.moonFraction, pal);

    const signLineY = discY + (isStory ? 178 : 118);
    ctx.fillStyle = pal.accentSoft;
    ctx.font = `600 ${isStory ? 34 : 25}px ${BODY_FONT}`;
    ctx.fillText(
      `${data.sunGlyph} ${data.sunSign}   ·   ${data.moonGlyph} ${data.moonSign}`,
      w / 2,
      signLineY,
    );

    if (data.signLine) {
      ctx.fillStyle = pal.muted;
      ctx.font = `500 ${isStory ? 26 : 20}px ${BODY_FONT}`;
      ctx.fillText(data.signLine, w / 2, signLineY + (isStory ? 50 : 34));
    }

    // Main quote box
    const qY = isStory ? 810 : 540;
    const qH = isStory ? 530 : 255;
    drawRoundedRect(ctx, 108, qY, w - 216, qH, 36);
    ctx.fillStyle = pal.cardBg;
    ctx.fill();
    ctx.strokeStyle = pal.cardBorder;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    drawFourPointStar(ctx, w / 2, qY + (isStory ? 72 : 42), 14, 3.8, pal.accent, 0.85);

    ctx.fillStyle = pal.ink;
    ctx.font = `600 ${isStory ? 62 : 42}px ${DISPLAY_FONT}`;
    const mLines = wrapText(ctx, `“${data.motivation}”`, w - 300, isStory ? 5 : 3);
    const startLineY =
      qY + qH / 2 - ((mLines.length - 1) * (isStory ? 76 : 50)) / 2 + (isStory ? 16 : 10);
    mLines.forEach((line, i) => {
      ctx.fillText(line, w / 2, startLineY + i * (isStory ? 76 : 50));
    });

    // Focus hours
    const hourY = qY + qH + (isStory ? 110 : 58);
    ctx.fillStyle = pal.accent;
    ctx.font = `600 ${isStory ? 24 : 18}px ${BODY_FONT}`;
    ctx.fillText(labels.focusHoursLabel, w / 2, hourY);

    ctx.fillStyle = pal.ink;
    ctx.font = `600 ${isStory ? 50 : 34}px ${DISPLAY_FONT}`;
    ctx.fillText(data.luckyHours, w / 2, hourY + (isStory ? 56 : 36));
  } else if (data.kind === "compatibility") {
    const cy = isStory ? 590 : 395;
    const offset = isStory ? 162 : 140;
    const cr = isStory ? 128 : 92;

    // Interlocking rings
    ctx.save();
    ctx.fillStyle = "rgba(223, 189, 114, 0.08)";
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(w / 2 - offset, cy, cr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(w / 2 + offset, cy, cr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = pal.accentSoft;
    ctx.font = `500 ${isStory ? 132 : 96}px ${DISPLAY_FONT}`;
    ctx.fillText(data.a.glyph, w / 2 - offset, cy + 6);
    ctx.fillText(data.b.glyph, w / 2 + offset, cy + 6);

    const namesY = cy + cr + (isStory ? 66 : 42);
    ctx.fillStyle = pal.ink;
    ctx.font = `600 ${isStory ? 44 : 32}px ${DISPLAY_FONT}`;
    ctx.fillText(`${data.a.name}  &  ${data.b.name}`, w / 2, namesY);

    ctx.fillStyle = pal.muted;
    ctx.font = `500 ${isStory ? 26 : 19}px ${BODY_FONT}`;
    ctx.fillText(`${data.a.element}  ·  ${data.b.element}`, w / 2, namesY + (isStory ? 48 : 32));

    const boxY = isStory ? 960 : 600;
    const boxH = isStory ? 480 : 275;
    drawRoundedRect(ctx, 112, boxY, w - 224, boxH, 36);
    ctx.fillStyle = pal.cardBg;
    ctx.fill();
    ctx.strokeStyle = pal.cardBorder;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = pal.accentSoft;
    ctx.font = `600 ${isStory ? 74 : 52}px ${DISPLAY_FONT}`;
    ctx.fillText(data.harmonyTitle, w / 2, boxY + (isStory ? 120 : 72));

    ctx.fillStyle = pal.ink;
    ctx.globalAlpha = 0.9;
    ctx.font = `400 ${isStory ? 34 : 23}px ${BODY_FONT}`;
    const bLines = wrapText(ctx, data.harmonyBody, w - 310, isStory ? 5 : 3);
    bLines.forEach((line, i) => {
      ctx.fillText(line, w / 2, boxY + (isStory ? 220 : 142) + i * (isStory ? 50 : 32));
    });
    ctx.globalAlpha = 1;
  } else if (data.kind === "dream") {
    const discY = isStory ? 485 : 340;
    drawMoonDisc(ctx, w / 2, discY, isStory ? 96 : 64, 0.14, pal);

    ctx.fillStyle = pal.accentSoft;
    ctx.font = `600 ${isStory ? 78 : 54}px ${DISPLAY_FONT}`;
    ctx.fillText(data.symbolName, w / 2, isStory ? 690 : 472);

    if (data.themes.length > 0) {
      ctx.fillStyle = pal.accent;
      ctx.font = `500 ${isStory ? 26 : 19}px ${BODY_FONT}`;
      ctx.fillText(data.themes.slice(0, 3).join("  ·  "), w / 2, isStory ? 765 : 526);
    }

    ctx.fillStyle = pal.ink;
    ctx.globalAlpha = 0.9;
    ctx.font = `400 ${isStory ? 35 : 23}px ${BODY_FONT}`;
    const mLines = wrapText(ctx, data.symbolMeaning, w - 220, isStory ? 5 : 3);
    let y = isStory ? 890 : 592;
    mLines.forEach((line) => {
      ctx.fillText(line, w / 2, y);
      y += isStory ? 52 : 32;
    });
    ctx.globalAlpha = 1;

    const qY = isStory ? 1230 : 722;
    const qH = isStory ? 300 : 175;
    drawRoundedRect(ctx, 114, qY, w - 228, qH, 32);
    ctx.fillStyle = pal.cardBg;
    ctx.fill();
    ctx.strokeStyle = pal.cardBorder;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = pal.accent;
    ctx.font = `600 ${isStory ? 24 : 18}px ${BODY_FONT}`;
    ctx.fillText(labels.reflectionLabel, w / 2, qY + (isStory ? 62 : 38));

    ctx.fillStyle = pal.accentSoft;
    ctx.font = `italic 500 ${isStory ? 44 : 30}px ${DISPLAY_FONT}`;
    const qLines = wrapText(ctx, `“${data.question}”`, w - 310, isStory ? 3 : 2);
    qLines.forEach((line, i) => {
      ctx.fillText(line, w / 2, qY + (isStory ? 138 : 90) + i * (isStory ? 54 : 36));
    });
  } else {
    // sky
    const discY = isStory ? 540 : 370;
    drawMoonDisc(ctx, w / 2, discY, isStory ? 156 : 102, data.moonFraction, pal);

    ctx.fillStyle = pal.ink;
    ctx.font = `600 ${isStory ? 86 : 60}px ${DISPLAY_FONT}`;
    ctx.fillText(data.moonPhaseLabel, w / 2, isStory ? 790 : 540);

    ctx.fillStyle = pal.accent;
    ctx.font = `600 ${isStory ? 29 : 22}px ${BODY_FONT}`;
    ctx.fillText(labels.illuminationLabel(data.illuminationPct), w / 2, isStory ? 856 : 592);

    ctx.fillStyle = pal.muted;
    ctx.font = `400 ${isStory ? 33 : 22}px ${BODY_FONT}`;
    const pmLines = wrapText(ctx, data.phaseMeaning, w - 230, isStory ? 3 : 2);
    pmLines.forEach((line, i) => {
      ctx.fillText(line, w / 2, (isStory ? 950 : 650) + i * (isStory ? 48 : 30));
    });

    const boxY = isStory ? 1140 : 736;
    const boxH = isStory ? 370 : 168;
    drawRoundedRect(ctx, 114, boxY, w - 228, boxH, 32);
    ctx.fillStyle = pal.cardBg;
    ctx.fill();
    ctx.strokeStyle = pal.cardBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = pal.accentSoft;
    ctx.font = `600 ${isStory ? 46 : 32}px ${DISPLAY_FONT}`;
    ctx.fillText(
      `${data.moonGlyph} ${data.moonSign}   ·   ${data.sunGlyph} ${data.sunSign}`,
      w / 2,
      boxY + (isStory ? 112 : 60),
    );

    ctx.fillStyle = pal.muted;
    ctx.font = `500 ${isStory ? 28 : 20}px ${BODY_FONT}`;
    const retroLine =
      data.retroNames.length > 0
        ? `${labels.retroCountLabel(data.retroNames.length)} · ${data.retroNames.join(", ")}`
        : labels.retroCountLabel(0);
    ctx.fillText(retroLine, w / 2, boxY + (isStory ? 210 : 114));

    if (isStory) {
      ctx.fillStyle = pal.muted;
      ctx.globalAlpha = 0.72;
      ctx.font = `400 22px ${BODY_FONT}`;
      ctx.fillText(data.sunDegree, w / 2, boxY + 286);
      ctx.globalAlpha = 1;
    }
  }

  // Soft disclaimer near bottom inside frame
  if (isStory) {
    ctx.fillStyle = pal.muted;
    ctx.globalAlpha = 0.6;
    ctx.font = `400 18px ${BODY_FONT}`;
    ctx.fillText(labels.disclaimerShort, w / 2, h - 226);
    ctx.globalAlpha = 1;
  }
}

export async function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Canvas export failed"));
    }, "image/png");
  });
}

export function buildShareCaption(data: StoryCardData, labels: StoryTextBundle): string {
  switch (data.kind) {
    case "big_three": {
      const asc = data.asc ? `${data.asc.glyph} ${data.asc.name}` : labels.timeUnknownShort;
      return `${labels.bigThreeLabel} — ${labels.sunLabel}: ${data.sun.glyph} ${data.sun.name} · ${labels.moonLabel}: ${data.moon.glyph} ${data.moon.name} · ${labels.ascLabel}: ${asc} (${labels.brandName})`;
    }
    case "tarot":
      return `${data.topicLabel} · ${data.cardName} (${data.reversed ? labels.reversed : labels.upright}) — “${data.question}” (${labels.brandName})`;
    case "daily":
      return `${labels.dailyEnergyLabel} (${data.dateLabel}): “${data.motivation}” · ${data.sunGlyph} ${data.sunSign} · ${data.moonGlyph} ${data.moonSign} (${labels.brandName})`;
    case "compatibility":
      return `${data.a.glyph} ${data.a.name} & ${data.b.glyph} ${data.b.name} — ${data.harmonyTitle} (${labels.brandName})`;
    case "dream":
      return `${labels.dreamLabel} · ${data.symbolName} — “${data.question}” (${labels.brandName})`;
    case "sky":
      return `${labels.skyLabel} (${data.dateLabel}): ${data.moonPhaseLabel} · ${data.moonGlyph} ${data.moonSign} · ${data.sunGlyph} ${data.sunSign} (${labels.brandName})`;
  }
}
