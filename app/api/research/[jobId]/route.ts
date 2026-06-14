// ============================================================
// GET /api/research/[jobId] — Get research job status and results
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { getJob } from '@/lib/jobStore';
import type { JobResultResponse } from '@/types/research';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  const { jobId } = await params;

  if (!jobId) {
    return NextResponse.json({ error: 'Missing jobId' }, { status: 400 });
  }

  const job = getJob(jobId);

  if (!job) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 });
  }

  const response: JobResultResponse = {
    query: job.query,
    status: job.status,
    answer: job.finalAnswer,
    confidence: job.confidence,
    caveats: job.caveats,
    sources: job.sources,
    claims: job.claims,
    images: job.images,
    methodology: job.methodology,
    error: job.error,
    isMock: job.isMock,
  };

  return NextResponse.json(response);
}
