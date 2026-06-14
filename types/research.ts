// ============================================================
// Research Oracle — Core TypeScript Types
// ============================================================

export type ResearchMode = 'fast' | 'balanced' | 'deep';
export type JobStatus = 'pending' | 'running' | 'completed' | 'failed';
export type SourceType = 'official' | 'sec_filing' | 'analyst' | 'news' | 'government' | 'blog' | 'unknown';

export interface ParsedQuestion {
  entity: string;
  metric: string;
  timeframe: string;
  geography: string;
  sourceStrategy: SourceType[];
  searchQueries: string[];
  isQuantitative: boolean;
}

export interface Source {
  id: string;
  jobId: string;
  url: string;
  domain: string;
  title: string;
  description: string;
  sourceType: SourceType;
  authorityScore: number; // 0–1
  recencyScore: number;
  scrapedMarkdown?: string;
  screenshotUrl?: string;
  imageUrls: string[];
  brandLogo?: string;
  publicationDate?: string;
}

export interface Claim {
  id: string;
  sourceId: string;
  value?: number | string;
  unit?: string;
  timeframe?: string;
  quote: string;
  confidence: number; // 0–1
  conflictsWith?: string[]; // ids of conflicting claims
  extractedAt: Date;
}

export interface MethodologyStep {
  step: number;
  label: string;
  description: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  durationMs?: number;
  meta?: Record<string, unknown>;
}

export interface ImageAsset {
  url: string;
  alt: string;
  sourceUrl: string;
  type: 'product' | 'screenshot' | 'logo' | 'chart' | 'editorial';
  width?: number;
  height?: number;
}

export interface ResearchJob {
  id: string;
  query: string;
  mode: ResearchMode;
  status: JobStatus;
  createdAt: Date;
  completedAt?: Date;
  parsedQuestion?: ParsedQuestion;
  finalAnswer?: string;
  confidence?: number; // 0–1
  caveats?: string[];
  methodology?: MethodologyStep[];
  sources?: Source[];
  claims?: Claim[];
  images?: ImageAsset[];
  error?: string;
  isMock?: boolean;
}

// API request/response types
export interface ResearchRequest {
  query: string;
  mode?: ResearchMode;
}

export interface ResearchResponse {
  jobId: string;
  status: JobStatus;
}

export interface JobResultResponse {
  query: string;
  status: JobStatus;
  answer?: string;
  confidence?: number;
  caveats?: string[];
  sources?: Source[];
  claims?: Claim[];
  images?: ImageAsset[];
  methodology?: MethodologyStep[];
  error?: string;
  isMock?: boolean;
}

// Context.dev API response types
export interface ContextDevSearchResult {
  url: string;
  title: string;
  description: string;
  relevance: 'high' | 'medium' | 'low';
  markdown: {
    markdown: string | null;
    code: 'SUCCESS' | 'NOT_REQUESTED' | 'TIMEOUT' | 'WEBSITE_ACCESS_ERROR' | 'ERROR';
  };
}

export interface ContextDevSearchResponse {
  results: ContextDevSearchResult[];
  query: string;
  key_metadata?: {
    credits_consumed: number;
    credits_remaining: number;
  };
}

export interface ContextDevScrapeMarkdownResponse {
  success: boolean;
  markdown: string;
  url: string;
  key_metadata?: {
    credits_consumed: number;
    credits_remaining: number;
  };
}

export interface ContextDevBrandResponse {
  domain: string;
  name?: string;
  description?: string;
  logos?: Array<{
    url: string;
    type: string;
    theme?: string;
  }>;
  colors?: Array<{
    hex: string;
    type: string;
  }>;
  industries?: string[];
  key_metadata?: {
    credits_consumed: number;
    credits_remaining: number;
  };
}

export interface ContextDevScreenshotResponse {
  url: string;
  screenshot: string; // base64 or URL
  key_metadata?: {
    credits_consumed: number;
    credits_remaining: number;
  };
}

export interface ContextDevImagesResponse {
  url: string;
  images: Array<{
    src: string;
    alt?: string;
    width?: number;
    height?: number;
    type: string;
  }>;
  key_metadata?: {
    credits_consumed: number;
    credits_remaining: number;
  };
}
