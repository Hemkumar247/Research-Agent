// ============================================================
// Source Discovery
// Finds, classifies, and ranks web sources by authority
// ============================================================

import { webSearch } from './contextDev';
import type { Source, SourceType, ParsedQuestion } from '@/types/research';

// Authority weights for each source type (higher = more authoritative)
const AUTHORITY_WEIGHTS: Record<SourceType, number> = {
  official: 0.95,
  sec_filing: 0.98,
  government: 0.90,
  analyst: 0.80,
  news: 0.65,
  blog: 0.35,
  unknown: 0.20,
};

// Domain patterns for classifying source types
const DOMAIN_PATTERNS: Array<{ pattern: RegExp; type: SourceType }> = [
  // SEC / government filings
  { pattern: /sec\.gov|edgar\.sec/i, type: 'sec_filing' },
  { pattern: /\.gov($|\/)/i, type: 'government' },
  // Official company IR pages
  { pattern: /investor\.(apple|microsoft|google|amazon|meta|tesla|samsung)/i, type: 'official' },
  { pattern: /\/investor-relations\//i, type: 'official' },
  // Known analyst firms
  {
    pattern:
      /idc\.com|gartner\.com|forrester\.com|counterpoint|statista|bloomberg|reuters|wsj\.com|ft\.com|barclays|jpmorgan|goldmansachs|mckinsey|bain\.com/i,
    type: 'analyst',
  },
  // News outlets
  {
    pattern:
      /nytimes|washingtonpost|theguardian|bbc|cnbc|techcrunch|theverge|engadget|arstechnica|wired|businessinsider|appleinsider|macrumors|9to5mac/i,
    type: 'news',
  },
];

/**
 * Classify a URL/domain into a source type.
 */
export function classifySource(url: string, title?: string): SourceType {
  for (const { pattern, type } of DOMAIN_PATTERNS) {
    if (pattern.test(url) || (title && pattern.test(title))) {
      return type;
    }
  }
  return 'unknown';
}

/**
 * Score the authority of a source (0–1).
 */
export function scoreSourceAuthority(sourceType: SourceType, url: string): number {
  const base = AUTHORITY_WEIGHTS[sourceType] ?? 0.2;
  const httpsBonus = url.startsWith('https://') ? 0.02 : 0;
  return Math.min(1, base + httpsBonus);
}

/**
 * Score recency of a source based on publication date.
 */
export function scoreRecency(publicationDate?: string): number {
  if (!publicationDate) return 0.5;
  const date = new Date(publicationDate);
  if (isNaN(date.getTime())) return 0.5;
  const ageDays = (Date.now() - date.getTime()) / (1000 * 60 * 60 * 24);
  if (ageDays < 7) return 1.0;
  if (ageDays < 30) return 0.9;
  if (ageDays < 90) return 0.8;
  if (ageDays < 365) return 0.7;
  if (ageDays < 730) return 0.55;
  return 0.4;
}

/**
 * Rank sources by combined authority + recency score.
 */
export function rankSources(sources: Source[]): Source[] {
  return [...sources].sort((a, b) => {
    const scoreA = a.authorityScore * 0.7 + a.recencyScore * 0.3;
    const scoreB = b.authorityScore * 0.7 + b.recencyScore * 0.3;
    return scoreB - scoreA;
  });
}

/**
 * Discover sources for a parsed research question using Context.dev web search.
 */
export async function discoverSources(
  parsed: ParsedQuestion,
  queries: string[],
  jobId: string
): Promise<Source[]> {
  const allResults: Source[] = [];
  const seenUrls = new Set<string>();

  const excludeDomains = ['pinterest.com', 'reddit.com', 'quora.com', 'yahoo.com', 'ask.com'];

  for (const query of queries) {
    try {
      const searchResponse = await webSearch({
        query,
        scrapeMarkdown: true,
        excludeDomains,
        freshness: 'last_year',
      });

      for (const result of searchResponse.results) {
        if (seenUrls.has(result.url)) continue;
        seenUrls.add(result.url);

        let domain: string;
        try {
          domain = new URL(result.url).hostname.replace('www.', '');
        } catch {
          continue;
        }

        const sourceType = classifySource(result.url, result.title);
        const authorityScore = scoreSourceAuthority(sourceType, result.url);

        // Generate a more unique ID since 'https://www' always base64 encodes to 'aHR0cHM6Ly93'
        const uniqueId = Buffer.from(result.url).toString('base64').replace(/[^a-zA-Z0-9]/g, '').slice(-16) + '-' + Math.random().toString(36).slice(2, 8);

        allResults.push({
          id: `src-${uniqueId}`,
          jobId,
          url: result.url,
          domain,
          title: result.title,
          description: result.description,
          sourceType,
          authorityScore,
          recencyScore: 0.7,
          scrapedMarkdown:
            result.markdown?.code === 'SUCCESS' && result.markdown.markdown
              ? result.markdown.markdown
              : undefined,
          imageUrls: [],
        });
      }
    } catch (err) {
      console.error(`Source discovery failed for query "${query}":`, err);
    }
  }

  // Keep best source per domain
  const byDomain = new Map<string, Source>();
  for (const source of allResults) {
    const existing = byDomain.get(source.domain);
    if (!existing || source.authorityScore > existing.authorityScore) {
      byDomain.set(source.domain, source);
    }
  }

  return rankSources(Array.from(byDomain.values()));
}

/**
 * Get mock sources when Context.dev API is unavailable.
 */
export function getMockSources(jobId: string, _entity: string): Source[] {
  // Import mock data inline to avoid circular deps
  return [
    {
      id: 'src-mock-001',
      jobId,
      url: 'https://www.apple.com/newsroom/pdfs/fy2024-q4/FY24_Q4_Consolidated_Financial_Statements.pdf',
      domain: 'apple.com',
      title: 'Apple Q4 FY2024 Financial Results',
      description: 'Apple reports fourth quarter results. Revenue totaled $94.9 billion with strong wearables performance.',
      sourceType: 'official',
      authorityScore: 0.97,
      recencyScore: 0.9,
      scrapedMarkdown: '## Apple Q4 FY2024 Earnings\n\nApple does not break out AirPods unit sales separately. Analyst estimates for total AirPods shipments in 2024 range from **85 to 100 million units globally**.',
      imageUrls: [],
    },
    {
      id: 'src-mock-002',
      jobId,
      url: 'https://www.counterpointresearch.com/reports/tws-headset-market/',
      domain: 'counterpointresearch.com',
      title: 'TWS Headset Market Report 2024 — Counterpoint Research',
      description: 'Global True Wireless Stereo headset shipments reached record levels in 2024.',
      sourceType: 'analyst',
      authorityScore: 0.82,
      recencyScore: 0.85,
      scrapedMarkdown: '## TWS Market 2024\n\nApple AirPods accounted for approximately 18-20% market share, implying roughly 90–116 million units shipped.',
      imageUrls: [],
    },
    {
      id: 'src-mock-003',
      jobId,
      url: 'https://www.idc.com/tracker/showProductInfo.jsp?prod_id=617',
      domain: 'idc.com',
      title: 'IDC Worldwide Quarterly Wearables Tracker 2024',
      description: 'IDC tracks global wearables shipments. Apple leads TWS category.',
      sourceType: 'analyst',
      authorityScore: 0.85,
      recencyScore: 0.80,
      scrapedMarkdown: "## IDC Wearables Q3 2024\n\nApple shipped an estimated 23 million AirPods units in Q3 2024. Annual estimate: 88–95 million units for FY2024.",
      imageUrls: [],
    },
    {
      id: 'src-mock-004',
      jobId,
      url: 'https://techcrunch.com/2024/11/01/apple-q4-earnings-wearables/',
      domain: 'techcrunch.com',
      title: "Apple Q4 earnings: Wearables revenue climbs despite AirPods sales mystery",
      description: "Apple's wearables segment hit $9 billion in Q4.",
      sourceType: 'news',
      authorityScore: 0.65,
      recencyScore: 0.88,
      scrapedMarkdown: "Apple's Wearables, Home & Accessories segment generated **$9.0 billion** in Q4 2024 revenue.",
      imageUrls: [],
    },
  ] as Source[];
}
