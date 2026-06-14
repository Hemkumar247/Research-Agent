// ============================================================
// Context.dev API Wrapper
// All endpoint paths are defined here — easy to update
// NEVER expose CONTEXT_DEV_API_KEY to the browser
// ============================================================

import type {
  ContextDevSearchResponse,
  ContextDevScrapeMarkdownResponse,
  ContextDevBrandResponse,
  ContextDevScreenshotResponse,
  ContextDevImagesResponse,
} from '@/types/research';

// ── Configuration ─────────────────────────────────────────────────────────────

const CONTEXT_DEV_BASE_URL = 'https://api.context.dev/v1';

// Endpoint paths — update these if Context.dev changes their API
const ENDPOINTS = {
  webSearch: '/web/search',
  scrapeMarkdown: '/web/scrape/markdown',
  scrapeHtml: '/web/scrape/html',
  scrapeImages: '/web/scrape/images',
  scrapeScreenshot: '/web/scrape/screenshot',
  crawlMarkdown: '/web/crawl/markdown',
  crawlSitemap: '/web/crawl/sitemap',
  brandByDomain: '/brand',
  brandSimplified: '/brand/simplified',
  extractStructured: '/web/extract',
} as const;

// ── Helpers ───────────────────────────────────────────────────────────────────

function getApiKey(): string {
  const key = process.env.CONTEXT_DEV_API_KEY;
  if (!key) {
    throw new Error('CONTEXT_DEV_API_KEY is not set. Add it to your .env.local file.');
  }
  return key;
}

async function contextFetch<T>(
  path: string,
  options: RequestInit & { params?: Record<string, string | boolean | number | undefined> } = {}
): Promise<T> {
  const apiKey = getApiKey();
  const { params, ...fetchOptions } = options;

  let url = `${CONTEXT_DEV_BASE_URL}${path}`;

  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined) searchParams.set(key, String(val));
    });
    if (searchParams.toString()) url += `?${searchParams.toString()}`;
  }

  const response = await fetch(url, {
    ...fetchOptions,
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      ...fetchOptions.headers,
    },
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({ message: response.statusText }));
    throw new Error(
      `Context.dev API error [${response.status}]: ${errorBody.message || response.statusText} (${path})`
    );
  }

  return response.json() as Promise<T>;
}

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Search the web and optionally scrape each result to Markdown.
 * POST /web/search
 */
export async function webSearch(params: {
  query: string;
  queryFanout?: boolean;
  freshness?: 'last_24_hours' | 'last_week' | 'last_month' | 'last_year';
  includeDomains?: string[];
  excludeDomains?: string[];
  scrapeMarkdown?: boolean;
}): Promise<ContextDevSearchResponse> {
  return contextFetch<ContextDevSearchResponse>(ENDPOINTS.webSearch, {
    method: 'POST',
    body: JSON.stringify({
      query: params.query,
      queryFanout: params.queryFanout ?? false,
      freshness: params.freshness,
      includeDomains: params.includeDomains,
      excludeDomains: params.excludeDomains,
      markdownOptions: {
        enabled: params.scrapeMarkdown ?? true,
        useMainContentOnly: true,
        includeLinks: false,
        includeImages: false,
      },
    }),
  });
}

/**
 * Scrape a single URL into clean Markdown.
 * GET /web/scrape/markdown
 */
export async function scrapeUrl(url: string, options?: {
  useMainContentOnly?: boolean;
  includeLinks?: boolean;
  includeImages?: boolean;
  maxAgeMs?: number;
}): Promise<ContextDevScrapeMarkdownResponse> {
  return contextFetch<ContextDevScrapeMarkdownResponse>(ENDPOINTS.scrapeMarkdown, {
    method: 'GET',
    params: {
      url,
      useMainContentOnly: options?.useMainContentOnly ?? true,
      includeLinks: options?.includeLinks ?? false,
      includeImages: options?.includeImages ?? false,
      maxAgeMs: options?.maxAgeMs ?? 86400000,
    },
  });
}

/**
 * Extract images from a web page.
 * GET /web/scrape/images
 */
export async function extractImages(url: string): Promise<ContextDevImagesResponse> {
  return contextFetch<ContextDevImagesResponse>(ENDPOINTS.scrapeImages, {
    method: 'GET',
    params: { url },
  });
}

/**
 * Capture a screenshot of a URL.
 * GET /web/scrape/screenshot
 */
export async function captureScreenshot(url: string, options?: {
  fullPage?: boolean;
}): Promise<ContextDevScreenshotResponse> {
  return contextFetch<ContextDevScreenshotResponse>(ENDPOINTS.scrapeScreenshot, {
    method: 'GET',
    params: {
      url,
      fullPage: options?.fullPage ?? false,
    },
  });
}

/**
 * Get brand intelligence (logos, colors, metadata) from a domain.
 * GET /brand
 */
export async function getBrandData(domain: string): Promise<ContextDevBrandResponse> {
  return contextFetch<ContextDevBrandResponse>(ENDPOINTS.brandByDomain, {
    method: 'GET',
    params: { domain },
  });
}

/**
 * Crawl a domain and scrape pages to Markdown.
 * GET /web/crawl/markdown
 */
export async function crawlDomain(
  url: string,
  options?: { maxPages?: number }
): Promise<{ pages: Array<{ url: string; markdown: string }> }> {
  return contextFetch(ENDPOINTS.crawlMarkdown, {
    method: 'GET',
    params: {
      url,
      maxPages: options?.maxPages ?? 5,
    },
  });
}

/**
 * Extract structured data from a URL using a JSON schema.
 * POST /web/extract
 */
export async function extractStructuredData(
  url: string,
  schema: Record<string, unknown>
): Promise<{ data: unknown; url: string }> {
  return contextFetch(ENDPOINTS.extractStructured, {
    method: 'POST',
    body: JSON.stringify({ url, schema }),
  });
}
