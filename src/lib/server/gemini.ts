import { GoogleGenAI } from "@google/genai";
import { env } from "$env/dynamic/private";
import { ApiError } from "$lib/server/api";

/**
 * Gemini model used by the trip assistant. `gemini-3.5-flash-lite` is fast and
 * available on the free AI Studio tier; override it with GEMINI_MODEL.
 */
export const GEMINI_MODEL = env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";

let client: GoogleGenAI | null = null;

export function getGemini(): GoogleGenAI {
  const apiKey = env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new ApiError(
      503,
      "The AI assistant is not configured yet. Add GEMINI_API_KEY to the environment and restart the app.",
    );
  }
  client ??= new GoogleGenAI({ apiKey });
  return client;
}
