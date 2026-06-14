// ============================================================
// Research Planner
// Parses natural language queries into structured research plans
// ============================================================

import { generateJSON, geminiAvailable } from './gemini';
import type { ParsedQuestion, SourceType } from '@/types/research';

/**
 * Parse a natural-language research question into structured components.
 */
export async function parseResearchQuestion(query: string): Promise<ParsedQuestion> {
  if (!geminiAvailable) {
    return getMockParsedQuestion(query);
  }

  const prompt = `
You are a research planning agent. Analyze the following research question and extract structured components.

Research Question: "${query}"

Return ONLY a JSON object with this exact structure:
{
  "entity": "the main subject/company/product being researched",
  "metric": "the specific data point being asked about (e.g. unit sales, revenue, market size)",
  "timeframe": "the time period referenced (e.g. 2024, Q3 2024, this year, all-time)",
  "geography": "the geographic scope (e.g. Global, US, Europe, or empty if not specified)",
  "sourceStrategy": ["array of source types from: official, sec_filing, analyst, news, government, blog"],
  "searchQueries": ["array of 3-5 specific search queries to find this data"],
  "isQuantitative": true or false
}

For sourceStrategy, order by priority (most authoritative first).
For searchQueries, include:
- Official source query (company IR page)
- Analyst report query
- News coverage query
- Government/statistical data query (if applicable)

Return ONLY the JSON, no other text.
`;

  try {
    return await generateJSON<ParsedQuestion>(prompt);
  } catch {
    return getMockParsedQuestion(query);
  }
}

/**
 * Generate diverse search queries to maximize source coverage.
 */
export function generateSearchQueries(parsed: ParsedQuestion, mode: string): string[] {
  const queries = [...parsed.searchQueries];

  // Add mode-specific extra queries
  if (mode === 'deep') {
    queries.push(
      `${parsed.entity} ${parsed.metric} ${parsed.timeframe} site:statista.com OR site:mckinsey.com`,
      `${parsed.entity} ${parsed.metric} analyst report ${parsed.timeframe}`,
      `"${parsed.entity}" "${parsed.metric}" ${parsed.timeframe} data`
    );
  }

  return queries.slice(0, mode === 'fast' ? 2 : mode === 'balanced' ? 3 : 5);
}

/**
 * Decide which source types to prioritize based on the query.
 */
export function decideSourceStrategy(parsed: ParsedQuestion): SourceType[] {
  const strategy: SourceType[] = ['official', 'sec_filing', 'analyst', 'news', 'government', 'blog'];

  // If explicitly financial/quantitative, put filings first
  if (parsed.metric.toLowerCase().includes('revenue') ||
      parsed.metric.toLowerCase().includes('sales') ||
      parsed.metric.toLowerCase().includes('units')) {
    return ['sec_filing', 'official', 'analyst', 'news', 'government', 'blog'];
  }

  return parsed.sourceStrategy?.length > 0 ? parsed.sourceStrategy : strategy;
}

// ── Mock fallback ─────────────────────────────────────────────────────────────

function getMockParsedQuestion(query: string): ParsedQuestion {
  const lower = query.toLowerCase();

  if (lower.includes('airpods') || lower.includes('apple')) {
    return {
      entity: 'Apple AirPods',
      metric: 'unit sales',
      timeframe: '2024',
      geography: 'Global',
      sourceStrategy: ['sec_filing', 'official', 'analyst', 'news', 'government', 'blog'],
      searchQueries: [
        'Apple AirPods unit sales 2024 annual report',
        'AirPods shipments 2024 IDC Counterpoint analyst',
        'Apple wearables revenue 2024 earnings',
        'How many AirPods sold 2024 global',
      ],
      isQuantitative: true,
    };
  }

  if (lower.includes('tesla') || lower.includes('model y')) {
    return {
      entity: 'Tesla Model Y',
      metric: 'unit deliveries',
      timeframe: '2024',
      geography: 'Global',
      sourceStrategy: ['official', 'sec_filing', 'analyst', 'news'],
      searchQueries: [
        'Tesla Model Y deliveries 2024 annual report',
        'Tesla vehicle production delivery 2024',
        'Tesla Q4 2024 delivery numbers',
      ],
      isQuantitative: true,
    };
  }

  // Generic fallback
  const words = query.split(' ');
  return {
    entity: words.slice(0, 3).join(' '),
    metric: 'data',
    timeframe: '2024',
    geography: 'Global',
    sourceStrategy: ['official', 'analyst', 'news', 'government', 'blog'],
    searchQueries: [
      query,
      `${query} 2024 data statistics`,
      `${query} research report`,
    ],
    isQuantitative: false,
  };
}
