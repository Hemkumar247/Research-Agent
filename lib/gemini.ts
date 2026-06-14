// ============================================================
// Gemini LLM Wrapper
// Used for query parsing, claim extraction, and synthesis
// ============================================================

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';
const GEMINI_MODEL = 'gemini-2.0-flash'; // fast and cost-effective

/**
 * Generate text using Google Gemini API (raw HTTP, no SDK dependency)
 */
export async function generateText(prompt: string, options?: {
  temperature?: number;
  maxOutputTokens?: number;
}): Promise<string> {
  if (!GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not set.');
  }

  const url = `${GEMINI_BASE_URL}/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: options?.temperature ?? 0.3,
        maxOutputTokens: options?.maxOutputTokens ?? 4096,
      },
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    if (response.status === 429) {
      setGeminiExhausted(true);
    }
    throw new Error(`Gemini API error [${response.status}]: ${JSON.stringify(err)}`);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Gemini returned an empty response.');
  return text;
}

// Global state to track Gemini API quota status (survives hot-reloads if attached to globalThis)
const globalForGemini = globalThis as unknown as {
  isGeminiQuotaExceeded?: boolean;
  quotaExceededTime?: number;
};

function setGeminiExhausted(status: boolean) {
  globalForGemini.isGeminiQuotaExceeded = status;
  globalForGemini.quotaExceededTime = status ? Date.now() : 0;
}

export function isGeminiExhausted(): boolean {
  if (globalForGemini.isGeminiQuotaExceeded && globalForGemini.quotaExceededTime) {
    // Keep it marked as exhausted for 5 minutes after a 429
    if (Date.now() - globalForGemini.quotaExceededTime < 300000) {
      return true;
    }
    setGeminiExhausted(false);
  }
  return false;
}

/**
 * Generate text and parse as JSON (strips markdown fences if present)
 */
export async function generateJSON<T>(prompt: string, options?: {
  temperature?: number;
}): Promise<T> {
  const raw = await generateText(prompt, { temperature: options?.temperature ?? 0.2 });
  // Strip markdown code fences
  const cleaned = raw
    .replace(/^```(?:json)?\n?/m, '')
    .replace(/\n?```$/m, '')
    .trim();
  return JSON.parse(cleaned) as T;
}

export const geminiAvailable = !!GEMINI_API_KEY;
