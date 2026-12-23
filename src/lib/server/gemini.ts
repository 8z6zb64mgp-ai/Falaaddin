import { GoogleGenAI } from "@google/genai";

export const DEFAULT_GEMINI_MODEL =
  (typeof process !== "undefined" && process.env["GEMINI_MODEL"]?.trim()) || "gemini-helium";

export function isGeminiConfigured(): boolean {
  const key = process.env["GEMINI_API_KEY"];
  return typeof key === "string" && key.trim().length > 0;
}

export function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env["GEMINI_API_KEY"];
  if (!apiKey || apiKey.trim().length === 0) return null;
  return new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

export function classifyGeminiError(error: unknown): {
  status: number;
  code: string;
  message: string;
} {
  const raw = error instanceof Error ? error.message : String(error ?? "");
  if (/API_KEY_INVALID|invalid api key|PERMISSION_DENIED/i.test(raw)) {
    return {
      status: 503,
      code: "api_key_invalid",
      message: "AI service credentials are invalid or not permitted.",
    };
  }
  if (/RESOURCE_EXHAUSTED|quota|429/i.test(raw)) {
    return {
      status: 429,
      code: "rate_limited",
      message: "AI request limit reached. Please try again shortly.",
    };
  }
  return {
    status: 502,
    code: "ai_upstream_error",
    message: "The AI service could not complete this request.",
  };
}
