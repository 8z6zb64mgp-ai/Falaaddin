import { describe, expect, it } from "vitest";
import { chartSummary } from "@/lib/astro/chart";
import { calculateNatalChart } from "@/lib/astro/ephemeris";
import { moonAt } from "@/lib/astro/moon";
import { elementHarmony, sunSignFromDate } from "@/lib/astro/zodiac";
import { matchDreamSymbols } from "@/lib/content/dreams";
import { checkAccess, isPremium } from "@/lib/entitlements";
import { NO_ENTITLEMENT } from "@/lib/types";

describe("birth chart ephemeris & honesty", () => {
  it("never derives ascendant or houses when the birth time is unknown", () => {
    const chart = chartSummary({
      birthDate: "1990-05-10",
      birthTime: null,
      birthTimeUnknown: true,
    });
    expect(chart.ascendant).toEqual({ status: "unavailable", reason: "birth_time_unknown" });
    expect(chart.houses).toBe("birth_time_unknown");
    expect(chart.planets).toBe("calculated");
  });

  it("calculates ascendant and houses with real ephemeris when time and coordinates are known", () => {
    const chart = chartSummary({
      birthDate: "1994-10-03",
      birthTime: "10:30",
      birthTimeUnknown: false,
      birthLat: 41.0082,
      birthLon: 28.9784,
      birthTz: 3,
    });
    expect(chart.ascendant.status).toBe("calculated");
    expect(chart.moon.status).toBe("calculated");
    expect(chart.houses).toBe("calculated");
    expect(chart.planets).toBe("calculated");
  });

  it("computes consistent natal chart positions and element totals for Istanbul", () => {
    const natal = calculateNatalChart({
      birthDate: "1994-10-03",
      birthTime: "10:30",
      birthTimeUnknown: false,
      birthCity: "İstanbul",
      birthCountry: "Türkiye",
      birthLat: 41.0082,
      birthLon: 28.9784,
      birthTz: 3,
    });
    expect(natal).not.toBeNull();
    // On 1994-10-03 Türkiye had already returned to EET (UTC+2), before permanent UTC+3 in 2016.
    expect(natal!.coords?.tz).toBe(2);
    expect(natal!.planets).toHaveLength(10);
    expect(natal!.sun.sign.id).toBe("libra");
    expect(natal!.moon.sign.id).toBe("virgo");
    expect(natal!.ascendant?.sign.id).toBe("sagittarius");
    expect(natal!.houses).toHaveLength(12);
    // 10 planets + Ascendant when birth time and coordinates are known.
    const totalElements = Object.values(natal!.elements).reduce((a, b) => a + b, 0);
    expect(totalElements).toBe(11);
  });

  it("ignores a stored time if the user says it is unknown", () => {
    const chart = chartSummary({
      birthDate: "1990-05-10",
      birthTime: "08:30",
      birthTimeUnknown: true,
      birthLat: 41.0082,
      birthLon: 28.9784,
      birthTz: 3,
    });
    expect(chart.houses).toBe("birth_time_unknown");
    expect(chart.ascendant).toEqual({ status: "unavailable", reason: "birth_time_unknown" });
  });
});

describe("sun sign by calendar date", () => {
  it("maps dates to signs, including the year wrap", () => {
    expect(sunSignFromDate(5, 10).sign.id).toBe("taurus");
    expect(sunSignFromDate(12, 22).sign.id).toBe("capricorn");
    expect(sunSignFromDate(1, 5).sign.id).toBe("capricorn");
    expect(sunSignFromDate(1, 20).sign.id).toBe("aquarius");
    expect(sunSignFromDate(3, 20).sign.id).toBe("pisces");
  });

  it("flags birthdays next to a sign boundary", () => {
    expect(sunSignFromDate(3, 21).nearBoundary).toBe(true);
    expect(sunSignFromDate(5, 10).nearBoundary).toBe(false);
  });
});

describe("premium gating", () => {
  it("free users get one card but not premium spreads, AI chat, or detailed chart reports", () => {
    expect(checkAccess("tarot_one_card", false)).toEqual({ allowed: true });
    expect(checkAccess("tarot_three_cards", false)).toEqual({
      allowed: false,
      reason: "premium_required",
    });
    expect(checkAccess("reading_monthly", false)).toEqual({
      allowed: false,
      reason: "premium_required",
    });
    expect(checkAccess("ai_chat", false)).toEqual({ allowed: false, reason: "premium_required" });
    expect(checkAccess("chart_detailed", false)).toEqual({
      allowed: false,
      reason: "premium_required",
    });
    expect(checkAccess("transits_advanced", false)).toEqual({
      allowed: false,
      reason: "premium_required",
    });
    expect(checkAccess("journal_reports", false)).toEqual({
      allowed: false,
      reason: "premium_required",
    });
    expect(checkAccess("tarot_three_cards", true)).toEqual({ allowed: true });
    expect(checkAccess("ai_chat", true)).toEqual({ allowed: true });
  });

  it("free users get one dream and one coffee submission a day", () => {
    expect(checkAccess("dream", false, 0)).toEqual({ allowed: true });
    expect(checkAccess("dream", false, 1)).toEqual({ allowed: false, reason: "daily_limit" });
    expect(checkAccess("coffee", false, 1)).toEqual({ allowed: false, reason: "daily_limit" });
    expect(checkAccess("dream", true, 5)).toEqual({ allowed: true });
  });

  it("only a server-verified, unexpired entitlement counts as premium", () => {
    const now = new Date("2026-12-22T00:00:00Z");
    expect(isPremium(NO_ENTITLEMENT, now)).toBe(false);
    const base = { platform: "ios" as const, productId: "p", status: "active" as const };
    expect(isPremium({ ...base, expiresAt: "2027-01-01T00:00:00Z", verifiedAt: null }, now)).toBe(
      false,
    );
    expect(
      isPremium(
        { ...base, expiresAt: "2026-12-01T00:00:00Z", verifiedAt: "2026-11-01T00:00:00Z" },
        now,
      ),
    ).toBe(false);
    expect(
      isPremium(
        { ...base, expiresAt: "2027-01-01T00:00:00Z", verifiedAt: "2026-12-01T00:00:00Z" },
        now,
      ),
    ).toBe(true);
  });
});

describe("content helpers", () => {
  it("pairs elements the traditional way", () => {
    expect(elementHarmony("fire", "fire")).toBe("kindred");
    expect(elementHarmony("fire", "air")).toBe("complementary");
    expect(elementHarmony("fire", "water")).toBe("growth");
  });

  it("finds dream symbols in Turkish text without false matches", () => {
    const ids = matchDreamSymbols("Rüyamda denizde yüzüyordum ve bir yılan gördüm.").map(
      (s) => s.id,
    );
    expect(ids).toEqual(["water", "snake"]);
    expect(matchDreamSymbols("Bugün çok düşündüm ve sunum hazırladım.")).toEqual([]);
  });

  it("reports a full moon near a known full moon date", () => {
    // Full moon on 2024-01-25 (17:54 UTC).
    const moon = moonAt(new Date("2024-01-25T18:00:00Z"));
    expect(moon.phase).toBe("full");
    expect(moon.illumination).toBeGreaterThan(0.97);
  });

  it("supports creating, updating, publishing, and deleting editorial entries in local adapter", async () => {
    const { createLocalServices } = await import("@/lib/services/local");
    const svc = createLocalServices();
    const created = await svc.editorial.create({
      type: "daily",
      locale: "tr",
      title: "Test Başlık",
      body: "Test gövde metni",
      state: "draft",
    });
    expect(created.state).toBe("draft");
    expect((await svc.editorial.list("daily", "tr")).some((x) => x.id === created.id)).toBe(true);

    const updated = await svc.editorial.update(created.id, { state: "published" });
    expect(updated.state).toBe("published");

    await svc.editorial.remove(created.id);
    expect((await svc.editorial.list("daily", "tr")).some((x) => x.id === created.id)).toBe(false);
  });
});

describe("shareable story cards", () => {
  it("formats honest captions including unknown birth time", async () => {
    const { buildShareCaption } = await import("@/lib/share/story-card");
    const labels = {
      brandName: "Yıldızım",
      tagline: "Gökyüzünün sana fısıldadıkları",
      bigThreeLabel: "Üç Temel Nokta",
      sunLabel: "Güneş",
      moonLabel: "Ay",
      ascLabel: "Yükselen",
      timeUnknownShort: "Saat bilinmiyor",
      elementsLabel: "Element dağılımı",
      upright: "Düz",
      reversed: "Ters",
      reflectionLabel: "Üzerine düşün",
      dailyEnergyLabel: "Günün Enerjisi",
      focusHoursLabel: "Odak saatleri",
      compatibilityLabel: "Element Uyumu",
      dreamLabel: "Rüya Sembolü",
      skyLabel: "Gökyüzü Özeti",
      illuminationLabel: (p: number) => `%${p}`,
      retroCountLabel: (c: number) => `${c}`,
      disclaimerShort: "Yansıtma amaçlıdır.",
    };

    const bigThree = buildShareCaption(
      {
        kind: "big_three",
        dateLabel: "22 Aralık 2026",
        showName: false,
        sun: { glyph: "♎", name: "Terazi", degree: "10°" },
        moon: { glyph: "♍", name: "Başak", degree: "22°" },
        asc: null,
        elements: [],
      },
      labels,
    );
    expect(bigThree).toContain("Saat bilinmiyor");
    expect(bigThree).toContain("Terazi");

    const tarot = buildShareCaption(
      {
        kind: "tarot",
        dateLabel: "22 Aralık 2026",
        topicLabel: "Genel yaşam",
        positionLabel: "Günlük odak",
        cardId: "star",
        numeral: "XVII",
        cardName: "Yıldız",
        reversed: false,
        meaning: "Umut ve yenilenme",
        question: "Sana umut veren küçük şey ne?",
      },
      labels,
    );
    expect(tarot).toContain("Yıldız (Düz)");
    expect(tarot).toContain("Sana umut veren küçük şey ne?");
  });
});
