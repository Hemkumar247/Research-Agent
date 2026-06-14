// ============================================================
// Evidence Extractor
// Uses Gemini to extract structured claims from scraped markdown
// ============================================================

import { generateJSON, geminiAvailable } from './gemini';
import { buildMockClaims } from './mockData';
import type { Claim, Source } from '@/types/research';

interface RawClaim {
  value?: number | string;
  unit?: string;
  timeframe?: string;
  quote: string;
  confidence: number;
}

/**
 * Extract structured claims from a scraped source document.
 */
export async function extractClaims(
  source: Source,
  researchContext: string
): Promise<Claim[]> {
  if (!source.scrapedMarkdown || source.scrapedMarkdown.length < 50) {
    return [];
  }

  // Use mock data for mock sources
  if (source.id.startsWith('src-mock-')) {
    return buildMockClaims(source);
  }

  if (!geminiAvailable) {
    return [];
  }

  // Truncate very long documents to avoid token limits
  const truncatedMarkdown = source.scrapedMarkdown.slice(0, 8000);

  const prompt = `
You are a data extraction agent. Extract quantitative claims from the following document that are relevant to: "${researchContext}"

Document from ${source.url}:
---
${truncatedMarkdown}
---

Return a JSON array of extracted claims. Each claim must have:
{
  "value": <number or string value, e.g. 90000000 or "85-100 million" or null>,
  "unit": <unit of measurement, e.g. "units", "USD billions", "%" or null>,
  "timeframe": <time period, e.g. "2024", "Q4 FY2024", "full-year 2024" or null>,
  "quote": <exact quote from source (max 200 chars)>,
  "confidence": <0.0 to 1.0 based on specificity and source quality>
}

Rules:
- Only include claims with actual data/numbers
- Include ranges when exact figures aren't available (e.g. "85-100 million")
- Set confidence lower for estimates vs confirmed data
- If the document explicitly says a figure is NOT disclosed, create a claim noting that with confidence 0.9
- Return empty array [] if no relevant claims found
- Return ONLY the JSON array, no other text

Return max 5 most relevant claims.
`;

  try {
    const rawClaims = await generateJSON<RawClaim[]>(prompt);
    return rawClaims.map((claim, i) => ({
      id: `claim-${source.id}-${i}`,
      sourceId: source.id,
      value: claim.value,
      unit: claim.unit ?? undefined,
      timeframe: claim.timeframe ?? undefined,
      quote: claim.quote,
      confidence: Math.min(1, Math.max(0, claim.confidence)) * source.authorityScore,
      extractedAt: new Date(),
    }));
  } catch (err) {
    console.error(`Claim extraction failed for ${source.url}:`, err);
    return [];
  }
}

/**
 * Normalize numeric values across claims for comparison.
 */
export function normalizeNumbers(claims: Claim[]): Claim[] {
  return claims.map((claim) => {
    if (typeof claim.value === 'string') {
      const str = claim.value.toLowerCase();
      const millionMatch = str.match(/(\d+(?:\.\d+)?)\s*m(?:illion)?/);
      const billionMatch = str.match(/(\d+(?:\.\d+)?)\s*b(?:illion)?/);
      if (millionMatch) {
        return { ...claim, value: parseFloat(millionMatch[1]) * 1_000_000 };
      }
      if (billionMatch) {
        return { ...claim, value: parseFloat(billionMatch[1]) * 1_000_000_000 };
      }
    }
    return claim;
  });
}

/**
 * Detect conflicting claims across sources.
 */
export function detectConflicts(claims: Claim[]): Claim[] {
  const numericClaims = claims.filter((c) => typeof c.value === 'number');

  return claims.map((claim) => {
    if (typeof claim.value !== 'number') return claim;

    const val = claim.value as number;
    const conflicts = numericClaims
      .filter((other) => {
        if (other.id === claim.id) return false;
        if (typeof other.value !== 'number') return false;
        const diff = Math.abs((other.value as number) - val) / (val || 1);
        return diff > 0.3;
      })
      .map((c) => c.id);

    return { ...claim, conflictsWith: conflicts.length > 0 ? conflicts : undefined };
  });
}
