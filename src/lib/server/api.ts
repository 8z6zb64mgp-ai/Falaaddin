import { z } from "zod";
import {
  classifyGeminiError,
  createGeminiClient,
  DEFAULT_GEMINI_MODEL,
  isGeminiConfigured,
} from "./gemini";

const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
};

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host;
    const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
    const host = forwardedHost || request.headers.get("host");
    if (!host) return true;
    return originHost === host;
  } catch {
    return false;
  }
}

interface AuthCheckResult {
  ok: true;
  userId: string | null;
  accessToken: string | null;
  verifiedServer: boolean;
}

interface AuthCheckFail {
  ok: false;
  response: Response;
}

function supabaseServiceHeaders(
  serviceRoleKey: string,
  extra?: Record<string, string>,
): Record<string, string> {
  const headers: Record<string, string> = { apikey: serviceRoleKey, ...extra };
  // New sb_secret_ keys authenticate via the apikey header only; legacy JWT service_role keys use Bearer too.
  if (!serviceRoleKey.startsWith("sb_secret_")) {
    headers["Authorization"] = `Bearer ${serviceRoleKey}`;
  }
  return headers;
}

function supabaseReadHeaders(
  serviceRoleKey: string | undefined,
  publishableKey: string | undefined,
  userAccessToken: string | null,
  extra?: Record<string, string>,
): Record<string, string> | null {
  if (serviceRoleKey) return supabaseServiceHeaders(serviceRoleKey, extra);
  if (publishableKey && userAccessToken) {
    return {
      apikey: publishableKey,
      Authorization: `Bearer ${userAccessToken}`,
      ...extra,
    };
  }
  return null;
}

async function isUserPremiumServer(
  baseUrl: string,
  headers: Record<string, string>,
  userId: string,
): Promise<boolean> {
  const query = new URLSearchParams({
    user_id: `eq.${userId}`,
    select: "status,expires_at,verified_at",
    order: "verified_at.desc",
    limit: "1",
  });
  let entRes: Response;
  try {
    entRes = await fetch(`${baseUrl}/rest/v1/subscription_entitlements?${query.toString()}`, {
      headers,
    });
  } catch (err) {
    console.error("[FALORA entitlement]", err, userId);
    return false;
  }
  if (!entRes.ok) return false;
  const rows = (await entRes.json()) as Array<{
    status?: string;
    expires_at?: string | null;
    verified_at?: string | null;
  }>;
  const row = rows[0];
  return Boolean(
    row &&
    (row.status === "active" || row.status === "grace") &&
    row.verified_at &&
    (!row.expires_at || new Date(row.expires_at).getTime() > Date.now()),
  );
}

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 20;
const rateBuckets = new Map<string, number[]>();

function checkRateLimit(request: Request, scope: string, userId: string | null): Response | null {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("cf-connecting-ip")?.trim() ||
    "local";
  const key = `${scope}:${userId ?? ip}`;
  const now = Date.now();
  const recent = (rateBuckets.get(key) ?? []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX_REQUESTS) {
    return jsonResponse(
      { code: "rate_limited", error: "Too many requests. Please wait a moment and try again." },
      429,
    );
  }
  recent.push(now);
  rateBuckets.set(key, recent);
  if (rateBuckets.size > 5000) {
    for (const [k, v] of rateBuckets) {
      if (v.every((ts) => now - ts >= RATE_WINDOW_MS)) rateBuckets.delete(k);
    }
  }
  return null;
}

/**
 * Enforces the free-tier daily reading quota (1/day per type) server-side when
 * Supabase server credentials are configured. Premium users are unlimited.
 * Fails closed when the Supabase quota check itself errors.
 */
async function checkFreeDailyQuota(
  userId: string | null,
  accessToken: string | null,
  readingType: "dream" | "coffee",
): Promise<Response | null> {
  if (!userId) return null;
  const supabaseUrl = process.env["VITE_SUPABASE_URL"];
  const serviceRoleKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  const publishableKey = process.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  if (!supabaseUrl) return null;

  const baseHeaders = supabaseReadHeaders(serviceRoleKey, publishableKey, accessToken);
  if (!baseHeaders) return null;

  const baseUrl = supabaseUrl.replace(/\/$/, "");
  if (await isUserPremiumServer(baseUrl, baseHeaders, userId)) return null;

  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);
  const query = new URLSearchParams({
    user_id: `eq.${userId}`,
    type: `eq.${readingType}`,
    created_at: `gte.${startOfDay.toISOString()}`,
    select: "id",
  });
  let res: Response;
  try {
    res = await fetch(`${baseUrl}/rest/v1/readings?${query.toString()}`, {
      headers: {
        ...baseHeaders,
        Prefer: "count=exact",
        Range: "0-0",
      },
    });
  } catch (err) {
    console.error("[FALORA quota]", err, readingType);
    return jsonResponse(
      { code: "quota_unavailable", error: "Could not verify daily usage quota. Please try again." },
      503,
    );
  }
  if (!res.ok) {
    console.error("[FALORA quota]", res.status, readingType);
    return jsonResponse(
      { code: "quota_unavailable", error: "Could not verify daily usage quota. Please try again." },
      503,
    );
  }
  const range = res.headers.get("content-range") ?? "";
  const totalPart = range.split("/")[1];
  const count = totalPart && totalPart !== "*" ? Number(totalPart) : 0;
  if (Number.isFinite(count) && count >= 1) {
    return jsonResponse(
      { code: "daily_limit", error: "Daily free limit reached for this feature." },
      429,
    );
  }
  return null;
}

/**
 * Verifies user session and (optionally) active server-verified Premium entitlement
 * whenever Supabase credentials are configured in the environment.
 */
async function verifyAccess(
  request: Request,
  requirePremium: boolean,
): Promise<AuthCheckResult | AuthCheckFail> {
  const supabaseUrl = process.env["VITE_SUPABASE_URL"];
  const serviceRoleKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  const publishableKey = process.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  const apiKey = serviceRoleKey || publishableKey;
  if (!supabaseUrl || !apiKey) {
    return { ok: true, userId: null, accessToken: null, verifiedServer: false };
  }

  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.toLowerCase().startsWith("bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) {
    return {
      ok: false,
      response: jsonResponse({ code: "unauthorized", error: "Authentication required." }, 401),
    };
  }

  const baseUrl = supabaseUrl.replace(/\/$/, "");
  let userRes: Response;
  try {
    userRes = await fetch(`${baseUrl}/auth/v1/user`, {
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: apiKey,
      },
    });
  } catch (err) {
    console.error("[FALORA auth]", err);
    return {
      ok: false,
      response: jsonResponse(
        { code: "auth_unavailable", error: "Authentication service is temporarily unavailable." },
        503,
      ),
    };
  }
  if (!userRes.ok) {
    return {
      ok: false,
      response: jsonResponse({ code: "unauthorized", error: "Invalid session." }, 401),
    };
  }
  const user = (await userRes.json()) as { id?: unknown };
  const userId = typeof user.id === "string" ? user.id : null;
  if (!userId) {
    return {
      ok: false,
      response: jsonResponse({ code: "unauthorized", error: "Invalid user." }, 401),
    };
  }

  if (requirePremium) {
    const readHeaders = supabaseReadHeaders(serviceRoleKey, publishableKey, token);
    const active = readHeaders ? await isUserPremiumServer(baseUrl, readHeaders, userId) : false;
    if (!active) {
      return {
        ok: false,
        response: jsonResponse(
          { code: "premium_required", error: "Premium membership required." },
          403,
        ),
      };
    }
  }

  return { ok: true, userId, accessToken: token, verifiedServer: true };
}

function cleanFirstName(raw?: string): string | null {
  if (!raw) return null;
  const cleaned = raw
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[^\p{L}\p{M}' -]/gu, "")
    .trim();
  const first = cleaned.split(/\s+/)[0]?.slice(0, 30);
  return first && first.length > 0 ? first : null;
}

const ChatBodySchema = z.object({
  message: z.string().trim().min(1).max(2000),
  locale: z.enum(["tr", "en"]).default("tr"),
  userName: z.string().trim().max(60).optional(),
  chartContext: z.string().max(4000).optional(),
  memoryEnabled: z.boolean().default(true),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(4000),
      }),
    )
    .max(20)
    .optional(),
});

const DreamBodySchema = z.object({
  dream: z.string().trim().min(20).max(2500),
  mood: z.string().max(40).optional(),
  userName: z.string().trim().max(60).optional(),
  locale: z.enum(["tr", "en"]).default("tr"),
});

const CoffeeBodySchema = z.object({
  imageBase64: z.string().min(100).max(12_000_000),
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  userName: z.string().trim().max(60).optional(),
  locale: z.enum(["tr", "en"]).default("tr"),
});

const DeleteAccountBodySchema = z.object({
  confirm: z.literal(true),
});

async function parseJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function parseJsonFromModel(raw: string): unknown {
  const trimmed = raw.trim();
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
  try {
    return JSON.parse(unfenced);
  } catch {
    return undefined;
  }
}

async function handleChat(request: Request): Promise<Response> {
  const auth = await verifyAccess(request, true);
  if (!auth.ok) return auth.response;

  const rateErr = checkRateLimit(request, "chat", auth.userId);
  if (rateErr) return rateErr;

  const parsed = ChatBodySchema.safeParse(await parseJson(request));
  if (!parsed.success) {
    return jsonResponse({ code: "bad_request", error: "Invalid message payload." }, 400);
  }

  const ai = createGeminiClient();
  if (!ai) {
    return jsonResponse(
      { code: "api_key_missing", error: "GEMINI_API_KEY is not configured on the server." },
      503,
    );
  }

  const { message, locale, userName, chartContext, memoryEnabled, history } = parsed.data;
  const langLabel = locale === "tr" ? "Turkish (Türkçe)" : "English";
  const firstName = cleanFirstName(userName);

  const systemInstruction = [
    `You are FALORA Küre, a warm, sincere, intimate personal astrology companion speaking directly to the member as if sitting together in a quiet, heartfelt conversation — NEVER a detached lecture or robotic monologue.`,
    `Always respond strictly in ${langLabel}.`,
    firstName
      ? `The member's name is "${firstName}". Address them warmly and naturally by name (for example starting warmly with "${firstName}," or weaving their name once naturally into your message — never repeating it mechanically).`
      : `Speak directly and warmly in an intimate second-person voice ("sen" in Turkish / "you" in English).`,
    `Begin your reply with one concise, heartfelt, personal takeaway sentence (under 14 words) on its own first line so it shines inside the crystal orb reveal, then follow with 2 warm, flowing, conversational short paragraphs.`,
    `Focus on genuine, relatable, heartfelt interpretation for their real life (feelings, relationships, choices, inner peace). SKIP technical astrological jargon (degrees, orbs, house systems, aspect formulas, academic terminology) unless the user specifically asks for technical chart details — translate what the chart shows into plain, human, warm words.`,
    `Ground your reflections ONLY in the real calculated birth chart and transit data provided below. If Ascendant, houses, or exact birth time are marked unknown, gently note that only if relevant and NEVER invent or guess them.`,
    `Frame interpretations warmly as personal reflection and inspiration — never as certain future predictions or medical, legal, financial, or psychological advice.`,
    `Keep answers focused, warm, and engaging (roughly 120–220 words unless the user asks for more detail).`,
    chartContext
      ? `\n--- USER REAL BIRTH CHART & TRANSITS (use as background, do not recite technically) ---\n${chartContext}\n--- END CHART ---`
      : "",
  ]
    .filter(Boolean)
    .join("\n");

  const priorContext =
    memoryEnabled && history && history.length > 0
      ? history
          .slice(-12)
          .map((h) => `${h.role === "user" ? "User" : "FALORA AI"}: ${h.content}`)
          .join("\n\n")
      : "";

  const prompt = priorContext
    ? `Previous conversation context:\n${priorContext}\n\nLatest user message:\n${message}`
    : message;

  try {
    const interaction = await ai.interactions.create({
      model: DEFAULT_GEMINI_MODEL,
      input: prompt,
      system_instruction: systemInstruction,
      store: false,
    });
    const reply = interaction.output_text?.trim();
    if (!reply) {
      return jsonResponse({ code: "empty_response", error: "No response text was returned." }, 502);
    }
    return jsonResponse({ reply });
  } catch (err) {
    const classified = classifyGeminiError(err);
    console.error("[FALORA AI chat]", classified.code);
    return jsonResponse({ code: classified.code, error: classified.message }, classified.status);
  }
}

const DreamAnalysisSchema = z.object({
  symbols: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        meaning: z.string().trim().min(1),
      }),
    )
    .default([]),
  emotionalThemes: z.array(z.string().trim().min(1)).default([]),
  summary: z.string().trim().min(1),
  reflectionQuestions: z.array(z.string().trim().min(1)).default([]),
});

async function handleDream(request: Request): Promise<Response> {
  const auth = await verifyAccess(request, false);
  if (!auth.ok) return auth.response;

  const rateErr = checkRateLimit(request, "dream", auth.userId);
  if (rateErr) return rateErr;

  const quotaErr = await checkFreeDailyQuota(auth.userId, auth.accessToken, "dream");
  if (quotaErr) return quotaErr;

  const parsed = DreamBodySchema.safeParse(await parseJson(request));
  if (!parsed.success) {
    return jsonResponse(
      { code: "bad_request", error: "Dream text must be between 20 and 2500 characters." },
      400,
    );
  }

  const ai = createGeminiClient();
  if (!ai) {
    return jsonResponse(
      { code: "api_key_missing", error: "GEMINI_API_KEY is not configured on the server." },
      503,
    );
  }

  const { dream, mood, userName, locale } = parsed.data;
  const langLabel = locale === "tr" ? "Turkish (Türkçe)" : "English";
  const firstName = cleanFirstName(userName);

  let raw: string | undefined;
  try {
    const interaction = await ai.interactions.create({
      model: DEFAULT_GEMINI_MODEL,
      system_instruction: [
        `You are Nihan, FALORA's deeply warm, sincere, intimate dream confidante. Speak strictly in ${langLabel}.`,
        firstName
          ? `The dreamer's name is "${firstName}". Address them warmly and naturally by name right from the start (e.g., "${firstName}, ..." or "Sevgili ${firstName}, ...") as a close, caring friend would over late-night tea — never over-repeating their name mechanically.`
          : `Speak warmly and directly in an intimate second-person voice ("sen" in Turkish / "you" in English), like a caring close friend sitting across the table.`,
        `This is an intimate conversation, NEVER a dry monologue, dictionary lecture, or clinical report. Skip all technical, psychological, or academic jargon (no "bilinçaltı mekanizması", "sembolik arketip", "psikolojik katman", "duygusal analiz" or textbook definitions).`,
        `Put the full heart and weight of your response into the "summary" field: write 2–3 flowing, rich, deeply empathetic, conversational paragraphs (separated by blank lines \\n\\n, roughly 150–250 words total) that weave the dream's vivid moments, hidden feelings, and personal meaning together naturally as if speaking face-to-face.`,
        `In "symbols", include only 1–3 concise key images from the dream with a brief warm line (used for sharing cards). In "emotionalThemes", include 2–3 simple, human feeling words. In "reflectionQuestions", include just 1 gentle, conversational closing question a close friend would softly ask at the end of the chat.`,
        `Keep the tone grounded, kind, and reflective — never claiming absolute prophecy or psychological diagnosis.`,
      ].join("\n"),
      input: `${firstName ? `Dreamer's name: ${firstName}\n` : ""}${mood ? `Feeling on waking: ${mood}\n` : ""}Dream:\n${dream}`,
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            symbols: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  meaning: { type: "string" },
                },
                required: ["name", "meaning"],
              },
            },
            emotionalThemes: { type: "array", items: { type: "string" } },
            summary: { type: "string" },
            reflectionQuestions: { type: "array", items: { type: "string" } },
          },
          required: ["symbols", "emotionalThemes", "summary", "reflectionQuestions"],
        },
      },
    });
    raw = interaction.output_text?.trim();
  } catch (err) {
    const classified = classifyGeminiError(err);
    console.error("[FALORA AI dream]", classified.code);
    return jsonResponse({ code: classified.code, error: classified.message }, classified.status);
  }
  if (!raw) return jsonResponse({ code: "empty_response", error: "No analysis returned." }, 502);
  const decoded = parseJsonFromModel(raw);
  const validated = DreamAnalysisSchema.safeParse(decoded);
  if (!validated.success) {
    return jsonResponse(
      { code: "invalid_response", error: "The AI returned an unexpected analysis format." },
      502,
    );
  }
  return jsonResponse({ analysis: validated.data });
}

async function handleCoffee(request: Request): Promise<Response> {
  const auth = await verifyAccess(request, false);
  if (!auth.ok) return auth.response;

  const rateErr = checkRateLimit(request, "coffee", auth.userId);
  if (rateErr) return rateErr;

  const quotaErr = await checkFreeDailyQuota(auth.userId, auth.accessToken, "coffee");
  if (quotaErr) return quotaErr;

  const parsed = CoffeeBodySchema.safeParse(await parseJson(request));
  if (!parsed.success) {
    return jsonResponse(
      { code: "bad_request", error: "Please upload a valid JPEG, PNG, or WebP photo." },
      400,
    );
  }

  const ai = createGeminiClient();
  if (!ai) {
    return jsonResponse(
      { code: "api_key_missing", error: "GEMINI_API_KEY is not configured on the server." },
      503,
    );
  }

  const { imageBase64, mimeType, userName, locale } = parsed.data;
  const approxBytes = Math.floor((imageBase64.length * 3) / 4);
  if (approxBytes > 8 * 1024 * 1024) {
    return jsonResponse({ code: "too_large", error: "Image exceeds 8 MB limit." }, 413);
  }

  const langLabel = locale === "tr" ? "Turkish (Türkçe)" : "English";
  const firstName = cleanFirstName(userName);

  let raw: string | undefined;
  try {
    const interaction = await ai.interactions.create({
      model: DEFAULT_GEMINI_MODEL,
      system_instruction: [
        `You are FALORA's warm, sincere, intimate Turkish coffee cup (kahve falı) reader — speaking like a perceptive, affectionate friend reading a freshly turned cup across the table. Respond strictly in ${langLabel}.`,
        firstName
          ? `The member's name is "${firstName}". Address them warmly and naturally by name (especially opening "interpretation" with their name, e.g. "${firstName}, fincanını açtığımda...") without repeating it mechanically.`
          : `Speak warmly and directly in an intimate second-person voice ("sen" in Turkish / "you" in English).`,
        `Look carefully at the provided image. If the image does NOT clearly show the inside of a coffee cup with coffee grounds, set isCoffeeCup to false and explain gently and honestly without inventing symbols.`,
        `If it does show a coffee cup, base your reading ONLY on shapes/patterns you genuinely observe in the grounds, but skip cold or technical phrasing ("görsel analiz", "tespit edilen desenler", "telve dağılımı analizi").`,
        `Put real warmth and heart into the reading: write "interpretation" as 2 flowing, engaging, personal paragraphs telling the story of the cup directly to the member (not a stiff monologue), and write "love", "career", "money", and "general" in the same sincere, conversational, relatable voice.`,
        `Keep it reflective and joyful — never guaranteeing future events.`,
      ].join("\n"),
      input: [
        { type: "image", mime_type: mimeType, data: imageBase64 },
        {
          type: "text",
          text:
            locale === "tr"
              ? `${firstName ? `Üyenin adı: ${firstName}. ` : ""}Bu kahve fincanına samimi, içten bir dost sohbeti sıcaklığında bak; gerçekten gördüğün şekilleri teknik dile kaçmadan, doğrudan ona hitap ederek aşk, iş, para ve genel yaşam için yorumla.`
              : `${firstName ? `Member's name: ${firstName}. ` : ""}Read this coffee cup warmly like a caring friend across the table; weave only the shapes you genuinely see into a heartfelt, conversational interpretation covering love, career, money, and general life.`,
        },
      ],
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            isCoffeeCup: { type: "boolean" },
            symbols: { type: "array", items: { type: "string" } },
            love: { type: "string" },
            career: { type: "string" },
            money: { type: "string" },
            general: { type: "string" },
            interpretation: { type: "string" },
          },
          required: [
            "isCoffeeCup",
            "symbols",
            "love",
            "career",
            "money",
            "general",
            "interpretation",
          ],
        },
      },
    });
    raw = interaction.output_text?.trim();
  } catch (err) {
    const classified = classifyGeminiError(err);
    console.error("[FALORA AI coffee]", classified.code);
    return jsonResponse({ code: classified.code, error: classified.message }, classified.status);
  }
  if (!raw) return jsonResponse({ code: "empty_response", error: "No analysis returned." }, 502);
  const decoded = parseJsonFromModel(raw);
  const CoffeeAnalysisSchema = z.object({
    isCoffeeCup: z.boolean().default(true),
    symbols: z.array(z.string().trim().min(1)).default([]),
    love: z.string().default(""),
    career: z.string().default(""),
    money: z.string().default(""),
    general: z.string().default(""),
    interpretation: z.string().default(""),
  });
  const validated = CoffeeAnalysisSchema.safeParse(decoded);
  if (!validated.success) {
    return jsonResponse(
      { code: "invalid_response", error: "The AI returned an unexpected analysis format." },
      502,
    );
  }
  const data = validated.data;
  if (data.isCoffeeCup === false) {
    return jsonResponse(
      {
        code: "not_a_coffee_cup",
        error:
          data.general.trim().length > 0
            ? data.general
            : "Image does not clearly show coffee cup grounds.",
      },
      422,
    );
  }
  return jsonResponse(data);
}

/**
 * Deletes the authenticated user's coffee-photos storage objects and auth account
 * (cascading to all user tables). Requires Supabase server credentials.
 */
async function handleAccountDelete(request: Request): Promise<Response> {
  const supabaseUrl = process.env["VITE_SUPABASE_URL"];
  const serviceRoleKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(
      { code: "not_configured", error: "Supabase server credentials are not configured." },
      503,
    );
  }

  const auth = await verifyAccess(request, false);
  if (!auth.ok) return auth.response;
  if (!auth.userId) {
    return jsonResponse({ code: "unauthorized", error: "Authentication required." }, 401);
  }

  const rateErr = checkRateLimit(request, "account_delete", auth.userId);
  if (rateErr) return rateErr;

  const parsed = DeleteAccountBodySchema.safeParse(await parseJson(request));
  if (!parsed.success) {
    return jsonResponse(
      { code: "bad_request", error: "Explicit deletion confirmation is required." },
      400,
    );
  }

  const baseUrl = supabaseUrl.replace(/\/$/, "");
  const headers = supabaseServiceHeaders(serviceRoleKey, {
    "content-type": "application/json",
  });

  // Best-effort cleanup of private coffee-photos owned by this user.
  try {
    const listRes = await fetch(`${baseUrl}/storage/v1/object/list/coffee-photos`, {
      method: "POST",
      headers,
      body: JSON.stringify({ prefix: `${auth.userId}/`, limit: 1000 }),
    });
    if (listRes.ok) {
      const files = (await listRes.json()) as Array<{ id?: string | null; name?: string }>;
      const paths = files
        .map((f) =>
          f.id !== null && typeof f.name === "string" ? `${auth.userId}/${f.name}` : null,
        )
        .filter((p): p is string => Boolean(p));
      if (paths.length > 0) {
        await fetch(`${baseUrl}/storage/v1/object/coffee-photos`, {
          method: "DELETE",
          headers,
          body: JSON.stringify({ prefixes: paths }),
        });
      }
    }
  } catch {
    // Proceed with account deletion even if storage cleanup had nothing to remove.
  }

  const deleteRes = await fetch(
    `${baseUrl}/auth/v1/admin/users/${encodeURIComponent(auth.userId)}`,
    {
      method: "DELETE",
      headers: supabaseServiceHeaders(serviceRoleKey),
    },
  );
  if (!deleteRes.ok) {
    console.error("[FALORA account delete]", deleteRes.status);
    return jsonResponse({ code: "delete_failed", error: "Could not delete account." }, 502);
  }

  return jsonResponse({ deleted: true });
}

export async function handleApiRequest(request: Request): Promise<Response | null> {
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/api/")) return null;

  const supabaseUrl = process.env["VITE_SUPABASE_URL"];
  const serviceRoleKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  const publishableKey = process.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  const supabaseServerVerified = Boolean(supabaseUrl && (serviceRoleKey || publishableKey));
  const accountDeletionReady = Boolean(supabaseUrl && serviceRoleKey);

  if (url.pathname === "/api/ai/status" && request.method === "GET") {
    return jsonResponse({
      geminiConfigured: isGeminiConfigured(),
      supabaseServerVerified,
      dailyLimitEnforced: supabaseServerVerified,
      accountDeletionReady,
    });
  }

  if (request.method !== "POST") {
    return jsonResponse({ code: "method_not_allowed", error: "Method not allowed." }, 405);
  }
  if (!isSameOrigin(request)) {
    return jsonResponse({ code: "forbidden", error: "Cross-origin request rejected." }, 403);
  }

  if (url.pathname === "/api/ai/chat") return handleChat(request);
  if (url.pathname === "/api/ai/dream") return handleDream(request);
  if (url.pathname === "/api/ai/coffee") return handleCoffee(request);
  if (url.pathname === "/api/account/delete") return handleAccountDelete(request);

  return jsonResponse({ code: "not_found", error: "API route not found." }, 404);
}
