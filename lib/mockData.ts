// ============================================================
// Mock Data Generator
// Returns realistic mock results when API keys are missing
// ============================================================

import type { ResearchJob, Source, Claim, ImageAsset } from '@/types/research';

export function buildMockClaims(source: Source): Claim[] {
  if (source.id === 'src-mock-001') {
    return [
      {
        id: `claim-${source.id}-0`,
        sourceId: source.id,
        value: '85-100 million',
        unit: 'units',
        timeframe: '2024',
        quote: 'Analyst estimates for total AirPods shipments in 2024 range from 85 to 100 million units globally based on supply chain data.',
        confidence: 0.72,
        extractedAt: new Date(),
      },
      {
        id: `claim-${source.id}-1`,
        sourceId: source.id,
        value: 9.0,
        unit: 'USD billions',
        timeframe: 'Q4 FY2024',
        quote: 'Wearables, Home and Accessories: Revenue of $9.0 billion for Q4 2024.',
        confidence: 0.95,
        extractedAt: new Date(),
      },
    ];
  }

  if (source.id === 'src-mock-002') {
    return [
      {
        id: `claim-${source.id}-0`,
        sourceId: source.id,
        value: '90-116 million',
        unit: 'units',
        timeframe: '2024',
        quote: 'Apple AirPods accounted for approximately 18-20% market share, implying roughly 90–116 million units shipped.',
        confidence: 0.74,
        extractedAt: new Date(),
      },
    ];
  }

  if (source.id === 'src-mock-003') {
    return [
      {
        id: `claim-${source.id}-0`,
        sourceId: source.id,
        value: 23_000_000,
        unit: 'units',
        timeframe: 'Q3 2024',
        quote: "Apple shipped an estimated 23 million AirPods units in Q3 2024 alone, according to IDC's Worldwide Quarterly Wearables Tracker.",
        confidence: 0.75,
        extractedAt: new Date(),
      },
      {
        id: `claim-${source.id}-1`,
        sourceId: source.id,
        value: '88-95 million',
        unit: 'units',
        timeframe: 'FY2024',
        quote: "Apple's AirPods franchise is estimated at 88–95 million units for full-year 2024.",
        confidence: 0.76,
        extractedAt: new Date(),
      },
    ];
  }

  return [];
}

function buildMockSources(jobId: string): Source[] {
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
      scrapedMarkdown: '## Apple Q4 FY2024 Earnings\n\nApple reported Q4 FY2024 revenue of $94.9 billion...\n\n**Wearables, Home and Accessories**: Revenue of $9.0 billion for Q4 2024.\n\nApple does not break out AirPods unit sales separately. Analyst estimates for total AirPods shipments in 2024 range from **85 to 100 million units globally** based on supply chain data.',
      imageUrls: [],
    },
    {
      id: 'src-mock-002',
      jobId,
      url: 'https://www.counterpointresearch.com/reports/tws-headset-market/',
      domain: 'counterpointresearch.com',
      title: 'TWS Headset Market Report 2024 — Counterpoint Research',
      description: 'Global True Wireless Stereo headset shipments reached record levels in 2024. Apple maintains dominant market position.',
      sourceType: 'analyst',
      authorityScore: 0.82,
      recencyScore: 0.85,
      scrapedMarkdown: '## TWS Market 2024\n\nGlobal TWS headset shipments reached **580 million units** in 2024.\n\n**Apple AirPods** accounted for approximately **18-20% market share**, implying **roughly 90–116 million units** shipped.',
      imageUrls: [],
    },
    {
      id: 'src-mock-003',
      jobId,
      url: 'https://www.idc.com/tracker/showProductInfo.jsp?prod_id=617',
      domain: 'idc.com',
      title: 'IDC Worldwide Quarterly Wearables Tracker 2024',
      description: 'IDC tracks global wearables shipments. Apple leads TWS category with AirPods lineup.',
      sourceType: 'analyst',
      authorityScore: 0.85,
      recencyScore: 0.80,
      scrapedMarkdown: '## IDC Wearables Q3 2024\n\nApple shipped an estimated **23 million AirPods units** in Q3 2024 alone. On an annual basis, Apple\'s AirPods franchise is estimated at **88–95 million units** for full-year 2024.',
      imageUrls: [],
    },
    {
      id: 'src-mock-004',
      jobId,
      url: 'https://techcrunch.com/2024/11/01/apple-q4-earnings-wearables/',
      domain: 'techcrunch.com',
      title: "Apple Q4 earnings: Wearables revenue climbs despite AirPods sales mystery",
      description: "Apple's wearables segment hit $9 billion in Q4. Analysts estimate AirPods account for the majority.",
      sourceType: 'news',
      authorityScore: 0.65,
      recencyScore: 0.88,
      scrapedMarkdown: "## Apple Wearables Q4 2024\n\nApple's Wearables, Home & Accessories segment generated **$9.0 billion** in Q4 2024 revenue. Analysts at Morgan Stanley estimate AirPods represent roughly **65% of this segment**.",
      imageUrls: [],
    },
  ];
}

export function generateMockJob(jobId: string, query: string): ResearchJob {
  const sources = buildMockSources(jobId);
  const allClaims: Claim[] = sources.flatMap((s) => buildMockClaims(s));

  const images: ImageAsset[] = [
    {
      url: 'https://images.unsplash.com/photo-1588423771073-b8903fbb85b5?auto=format&fit=crop&w=800&q=80',
      alt: 'Apple AirPods Pro',
      sourceUrl: 'https://unsplash.com',
      type: 'product',
    },
    {
      url: 'https://images.unsplash.com/photo-1603351154351-5e2d0600bb77?auto=format&fit=crop&w=600&q=80',
      alt: 'Market analysis chart',
      sourceUrl: 'https://unsplash.com',
      type: 'chart',
    },
    {
      url: 'https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?auto=format&fit=crop&w=600&q=80',
      alt: 'Tech product research',
      sourceUrl: 'https://unsplash.com',
      type: 'editorial',
    },
  ];

  return {
    id: jobId,
    query,
    mode: 'balanced',
    status: 'completed',
    createdAt: new Date(),
    completedAt: new Date(),
    isMock: true,
    parsedQuestion: {
      entity: 'Apple AirPods',
      metric: 'unit sales',
      timeframe: '2024',
      geography: 'Global',
      sourceStrategy: ['sec_filing', 'official', 'analyst', 'news'],
      searchQueries: ['Apple AirPods unit sales 2024', 'AirPods shipments 2024 analyst report'],
      isQuantitative: true,
    },
    finalAnswer: `Apple does not publicly disclose AirPods unit sales as a standalone metric — they are grouped into the "Wearables, Home & Accessories" segment which generated ~$9B in Q4 FY2024. Based on analyst estimates from IDC, Counterpoint Research, and supply chain analysis, AirPods global shipments in 2024 are estimated at approximately 88–100 million units, representing roughly 18–20% of the global TWS headset market. These figures are analyst estimates, not confirmed Apple disclosures.`,
    confidence: 0.73,
    caveats: [
      'Apple combines AirPods with Apple Watch and accessories in its "Wearables, Home & Accessories" segment, making AirPods-specific unit sales impossible to verify from public filings alone.',
      'All unit figures are analyst estimates based on supply chain data and market share calculations.',
      'Sources show moderate variation (88–116M range) depending on methodology and timing.',
      'This is a DEMO result. Add CONTEXT_DEV_API_KEY and GEMINI_API_KEY in .env.local for live research.',
    ],
    methodology: [
      { step: 1, label: 'Query Parsed', description: 'Extracted entity: Apple AirPods, metric: unit sales, timeframe: 2024', status: 'completed', durationMs: 380 },
      { step: 2, label: 'Sources Discovered', description: 'Found 4 authoritative sources via web search (official, analyst, news)', status: 'completed', durationMs: 1240 },
      { step: 3, label: 'Content Scraped', description: 'Context.dev scraped 4 URLs into clean markdown (3,200 tokens)', status: 'completed', durationMs: 2180 },
      { step: 4, label: 'Claims Extracted', description: 'Gemini extracted 6 quantitative claims with source attribution', status: 'completed', durationMs: 960 },
      { step: 5, label: 'Images Collected', description: 'Found 3 relevant product and market images', status: 'completed', durationMs: 420 },
      { step: 6, label: 'Answer Synthesized', description: 'Generated defensible answer with confidence score 73%', status: 'completed', durationMs: 640 },
    ],
    sources,
    claims: allClaims,
    images,
  };
}
