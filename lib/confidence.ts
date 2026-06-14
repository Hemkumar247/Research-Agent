// ============================================================
// Confidence Scoring
// Multi-factor confidence calculation for research claims
// ============================================================

import type { Claim, Source } from '@/types/research';
import { scoreRecency } from './sourceDiscovery';

/**
 * Score cross-source agreement for a set of claims.
 * Returns a value 0–1 where 1 = perfect agreement.
 */
export function scoreCrossSourceAgreement(claims: Claim[]): number {
  const numericClaims = claims.filter((c) => typeof c.value === 'number');
  if (numericClaims.length < 2) return 0.5;

  const values = numericClaims.map((c) => c.value as number);
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
  const stdDev = Math.sqrt(variance);
  const cv = mean > 0 ? stdDev / mean : 1; // coefficient of variation

  // CV < 0.1 = very tight agreement → high score
  if (cv < 0.05) return 0.97;
  if (cv < 0.1) return 0.90;
  if (cv < 0.2) return 0.78;
  if (cv < 0.35) return 0.65;
  if (cv < 0.5) return 0.50;
  return 0.30;
}

/**
 * Calculate the final confidence score for a research result.
 */
export function calculateFinalConfidence(
  claims: Claim[],
  sources: Source[],
  hasOfficialData: boolean
): number {
  if (claims.length === 0) return 0.1;

  // 1. Average claim confidence weighted by source authority
  const sourcesById = new Map(sources.map((s) => [s.id, s]));
  let totalWeight = 0;
  let weightedConf = 0;

  for (const claim of claims) {
    const source = sourcesById.get(claim.sourceId);
    const weight = source?.authorityScore ?? 0.3;
    weightedConf += claim.confidence * weight;
    totalWeight += weight;
  }

  const avgClaimConf = totalWeight > 0 ? weightedConf / totalWeight : 0.3;

  // 2. Cross-source agreement bonus
  const agreementScore = scoreCrossSourceAgreement(claims);

  // 3. Official data bonus
  const officialBonus = hasOfficialData ? 0.1 : -0.1;

  // 4. Source diversity bonus
  const uniqueSourceTypes = new Set(sources.map((s) => s.sourceType)).size;
  const diversityBonus = Math.min(0.1, uniqueSourceTypes * 0.02);

  // 5. Recency score from sources
  const recencyScores = sources.map((s) => scoreRecency(s.publicationDate));
  const avgRecency = recencyScores.length
    ? recencyScores.reduce((a, b) => a + b, 0) / recencyScores.length
    : 0.5;

  // Weighted combination
  const raw =
    avgClaimConf * 0.40 +
    agreementScore * 0.25 +
    avgRecency * 0.15 +
    diversityBonus +
    officialBonus;

  return Math.min(0.99, Math.max(0.05, raw));
}

/**
 * Generate a confidence label and color for a score.
 */
export function getConfidenceLabel(score: number): {
  label: string;
  color: string;
  description: string;
} {
  if (score >= 0.85) {
    return {
      label: 'High Confidence',
      color: '#62f6b2',
      description: 'Multiple authoritative sources agree with consistent data.',
    };
  }
  if (score >= 0.65) {
    return {
      label: 'Moderate Confidence',
      color: '#55e7ff',
      description: 'Good sources available but some variation between estimates.',
    };
  }
  if (score >= 0.40) {
    return {
      label: 'Low Confidence',
      color: '#ffbe6b',
      description: 'Limited or conflicting sources. Treat as rough estimate.',
    };
  }
  return {
    label: 'Very Low Confidence',
    color: '#ff6f91',
    description: 'Insufficient authoritative data found. Estimate only.',
  };
}
