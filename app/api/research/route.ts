// ============================================================
// POST /api/research — Start a research job
// GET  /api/research — Get recent jobs
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { createJob, updateJob, getRecentJobs } from '@/lib/jobStore';
import { parseResearchQuestion, generateSearchQueries } from '@/lib/researchPlanner';
import { discoverSources, rankSources, getMockSources } from '@/lib/sourceDiscovery';
import { extractClaims, detectConflicts } from '@/lib/evidenceExtractor';
import { calculateFinalConfidence } from '@/lib/confidence';
import { generateFinalAnswer, generateCaveats, generateMethodology } from '@/lib/synthesizer';
import { extractImages, getBrandData, captureScreenshot } from '@/lib/contextDev';
import { isGeminiExhausted } from '@/lib/gemini';
import type { ResearchRequest, ResearchJob, ImageAsset, MethodologyStep } from '@/types/research';

const CONTEXT_DEV_AVAILABLE = !!process.env.CONTEXT_DEV_API_KEY;
const GEMINI_AVAILABLE = !!process.env.GEMINI_API_KEY;

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as ResearchRequest;
    const { query, mode = 'balanced' } = body;

    if (!query || typeof query !== 'string' || query.trim().length < 3) {
      return NextResponse.json({ error: 'Query must be at least 3 characters.' }, { status: 400 });
    }

    const jobId = uuidv4();
    const job: ResearchJob = {
      id: jobId,
      query: query.trim(),
      mode,
      status: 'running',
      createdAt: new Date(),
    };

    createJob(job);

    // Run research asynchronously (fire and forget)
    runResearch(jobId, query.trim(), mode).catch((err) => {
      console.error(`Research job ${jobId} failed:`, err);
      updateJob(jobId, { status: 'failed', error: String(err) });
    });

    return NextResponse.json({ jobId, status: 'running' }, { status: 202 });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function GET() {
  const recent = getRecentJobs(8);
  return NextResponse.json({ jobs: recent });
}

// ── Main research orchestrator ────────────────────────────────────────────────

async function runResearch(jobId: string, query: string, mode: string): Promise<void> {
  const timeline: Array<{ label: string; description: string; durationMs: number; status: 'completed' | 'failed' }> = [];
  const images: ImageAsset[] = [];

  // ── Mock mode or Gemini quota exhaustion fallback ─────────────────────────
  if (!CONTEXT_DEV_AVAILABLE || !GEMINI_AVAILABLE || isGeminiExhausted()) {
    // Simulate processing delay for UX
    await delay(1500);
    const { generateMockJob } = await import('@/lib/mockData');
    const mockJob = generateMockJob(jobId, query);
    updateJob(jobId, {
      ...mockJob,
      id: jobId,
      isMock: true,
      error: isGeminiExhausted() ? 'Gemini API key quota exceeded. Running in demo mode.' : undefined
    });
    return;
  }

  // ── Step 1: Parse query ───────────────────────────────────────────────────
  let t = Date.now();
  updateJob(jobId, { status: 'running', methodology: makeTimeline(timeline, 1, query) });

  let parsedQuestion;
  try {
    parsedQuestion = await parseResearchQuestion(query);
    timeline.push({ label: 'Query Parsed', description: `Entity: ${parsedQuestion.entity}, Metric: ${parsedQuestion.metric}, Timeframe: ${parsedQuestion.timeframe}`, durationMs: Date.now() - t, status: 'completed' });
  } catch {
    parsedQuestion = { entity: query, metric: 'data', timeframe: '2024', geography: 'Global', sourceStrategy: ['official', 'analyst', 'news'] as import('@/types/research').SourceType[], searchQueries: [query], isQuantitative: false };
    timeline.push({ label: 'Query Parsed', description: 'Fallback: using query as-is', durationMs: Date.now() - t, status: 'completed' });
  }

  // If Gemini failed during query parsing, abort live research to save Context.dev credits
  if (isGeminiExhausted()) {
    console.warn('Gemini quota exceeded during query parsing. Switching to mock mode to save Context.dev credits.');
    const { generateMockJob } = await import('@/lib/mockData');
    const mockJob = generateMockJob(jobId, query);
    updateJob(jobId, {
      ...mockJob,
      id: jobId,
      isMock: true,
      error: 'Gemini API quota exceeded. Falling back to mock data.'
    });
    return;
  }

  updateJob(jobId, { parsedQuestion, methodology: makeTimeline(timeline, 2, query) });

  // ── Step 2: Discover sources ──────────────────────────────────────────────
  t = Date.now();
  let sources = [];

  try {
    if (CONTEXT_DEV_AVAILABLE) {
      const searchQueries = generateSearchQueries(parsedQuestion, mode);
      sources = await discoverSources(parsedQuestion, searchQueries, jobId);
    } else {
      sources = getMockSources(jobId, parsedQuestion.entity);
    }

    // Limit sources by mode
    const maxSources = mode === 'fast' ? 3 : mode === 'balanced' ? 5 : 8;
    sources = rankSources(sources).slice(0, maxSources);

    timeline.push({ label: 'Sources Discovered', description: `Found ${sources.length} authoritative sources via web search`, durationMs: Date.now() - t, status: 'completed' });
  } catch (err) {
    timeline.push({ label: 'Sources Discovered', description: `Source discovery failed: ${String(err)}`, durationMs: Date.now() - t, status: 'failed' });
    sources = getMockSources(jobId, parsedQuestion.entity);
  }

  updateJob(jobId, { sources, methodology: makeTimeline(timeline, 3, query) });

  // ── Step 3: Scrape & enrich sources ──────────────────────────────────────
  t = Date.now();
  const enrichedSources = [...sources];

  if (CONTEXT_DEV_AVAILABLE) {
    await Promise.allSettled(
      enrichedSources.slice(0, 3).map(async (source, i) => {
        try {
          // Get brand logo
          const brand = await getBrandData(source.domain).catch(() => null);
          if (brand?.logos?.[0]?.url) {
            enrichedSources[i] = { ...enrichedSources[i], brandLogo: brand.logos[0].url };
          }
        } catch { /* swallow */ }
      })
    );
  }

  timeline.push({ label: 'Content Scraped', description: `Enriched ${enrichedSources.filter((s) => s.scrapedMarkdown).length} pages with Context.dev`, durationMs: Date.now() - t, status: 'completed' });
  updateJob(jobId, { sources: enrichedSources, methodology: makeTimeline(timeline, 4, query) });

  // ── Step 4: Extract claims ────────────────────────────────────────────────
  t = Date.now();
  let allClaims: import('@/types/research').Claim[] = [];

  try {
    const claimResults = await Promise.allSettled(
      enrichedSources.map((source) => extractClaims(source, query))
    );
    allClaims = claimResults
      .filter((r): r is PromiseFulfilledResult<Awaited<ReturnType<typeof extractClaims>>> => r.status === 'fulfilled')
      .flatMap((r) => r.value);

    allClaims = detectConflicts(allClaims);
    timeline.push({ label: 'Claims Extracted', description: `Extracted ${allClaims.length} quantitative claims with source attribution`, durationMs: Date.now() - t, status: 'completed' });
  } catch (err) {
    timeline.push({ label: 'Claims Extracted', description: `Extraction failed: ${String(err)}`, durationMs: Date.now() - t, status: 'failed' });
  }

  updateJob(jobId, { claims: allClaims, methodology: makeTimeline(timeline, 5, query) });

  // If Gemini failed during claim extraction, abort before doing expensive screenshot/image scraping
  if (isGeminiExhausted()) {
    console.warn('Gemini quota exceeded during claim extraction. Switching to mock mode to save Context.dev credits.');
    const { generateMockJob } = await import('@/lib/mockData');
    const mockJob = generateMockJob(jobId, query);
    updateJob(jobId, {
      ...mockJob,
      id: jobId,
      isMock: true,
      error: 'Gemini API quota exceeded during claim extraction. Falling back to mock data.'
    });
    return;
  }

  // ── Step 5: Fetch images ──────────────────────────────────────────────────
  t = Date.now();

  if (CONTEXT_DEV_AVAILABLE && enrichedSources.length > 0) {
    try {
      const imgResult = await extractImages(enrichedSources[0].url).catch(() => null);
      if (imgResult?.images) {
        const validImages = imgResult.images
          .filter((img) => img.src?.startsWith('http') && img.width && img.height && img.width > 200)
          .slice(0, 3);

        for (const img of validImages) {
          images.push({
            url: img.src,
            alt: img.alt ?? 'Research image',
            sourceUrl: enrichedSources[0].url,
            type: 'editorial',
            width: img.width,
            height: img.height,
          });
        }
      }

      // Screenshot of top source
      if (mode !== 'fast') {
        const screenshot = await captureScreenshot(enrichedSources[0].url).catch(() => null);
        if (screenshot?.screenshot) {
          enrichedSources[0] = { ...enrichedSources[0], screenshotUrl: screenshot.screenshot };
        }
      }
    } catch { /* swallow */ }
  }

  // Fallback images from Unsplash (always add some visual content)
  if (images.length < 2) {
    images.push(
      { url: 'https://images.unsplash.com/photo-1588423771073-b8903fbb85b5?auto=format&fit=crop&w=800&q=80', alt: 'Tech product research', sourceUrl: 'https://unsplash.com', type: 'editorial' },
      { url: 'https://images.unsplash.com/photo-1603351154351-5e2d0600bb77?auto=format&fit=crop&w=600&q=80', alt: 'Market analysis', sourceUrl: 'https://unsplash.com', type: 'chart' }
    );
  }

  timeline.push({ label: 'Images Collected', description: `Found ${images.length} relevant images`, durationMs: Date.now() - t, status: 'completed' });
  updateJob(jobId, { images, sources: enrichedSources, methodology: makeTimeline(timeline, 6, query) });

  // ── Step 6: Synthesize answer ─────────────────────────────────────────────
  t = Date.now();
  const hasOfficialData = enrichedSources.some((s) => ['official', 'sec_filing'].includes(s.sourceType));
  const confidence = calculateFinalConfidence(allClaims, enrichedSources, hasOfficialData);

  const [finalAnswer, caveats] = await Promise.all([
    generateFinalAnswer(query, allClaims, enrichedSources, confidence),
    generateCaveats(query, allClaims, enrichedSources),
  ]);

  timeline.push({ label: 'Answer Synthesized', description: `Generated defensible answer with ${Math.round(confidence * 100)}% confidence`, durationMs: Date.now() - t, status: 'completed' });

  updateJob(jobId, {
    status: 'completed',
    completedAt: new Date(),
    finalAnswer,
    confidence,
    caveats,
    sources: enrichedSources,
    claims: allClaims,
    images,
    methodology: generateMethodology(timeline),
  });
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function makeTimeline(
  completed: Array<{ label: string; description: string; durationMs: number; status: 'completed' | 'failed' }>,
  currentStep: number,
  _query: string
): MethodologyStep[] {
  const allSteps = [
    'Query Parsed',
    'Sources Discovered',
    'Content Scraped',
    'Claims Extracted',
    'Images Collected',
    'Answer Synthesized',
  ];

  return allSteps.map((label, i) => {
    const done = completed.find((c) => c.label === label);
    if (done) {
      return { step: i + 1, label, description: done.description, status: done.status, durationMs: done.durationMs };
    }
    if (i + 1 === currentStep) {
      return { step: i + 1, label, description: 'Processing...', status: 'running' };
    }
    return { step: i + 1, label, description: 'Waiting...', status: 'pending' };
  });
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
