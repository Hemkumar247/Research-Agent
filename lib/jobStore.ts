// ============================================================
// Job Store — In-Memory Research Job Management
// Replace with Redis/Supabase for production
// ============================================================

import type { ResearchJob } from '@/types/research';

// Global job store (persists across API requests in the same process, survives dev hot-reloads)
const globalForJobs = globalThis as unknown as { jobs?: Map<string, ResearchJob> };
const jobs = globalForJobs.jobs ?? new Map<string, ResearchJob>();
if (process.env.NODE_ENV !== 'production') {
  globalForJobs.jobs = jobs;
}

export function createJob(job: ResearchJob): void {
  jobs.set(job.id, job);
}

export function getJob(id: string): ResearchJob | undefined {
  return jobs.get(id);
}

export function updateJob(id: string, updates: Partial<ResearchJob>): ResearchJob | undefined {
  const existing = jobs.get(id);
  if (!existing) return undefined;
  const updated = { ...existing, ...updates };
  jobs.set(id, updated);
  return updated;
}

export function getAllJobs(): ResearchJob[] {
  return Array.from(jobs.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function getRecentJobs(limit = 5): ResearchJob[] {
  return getAllJobs()
    .filter((j) => j.status === 'completed')
    .slice(0, limit);
}

export function deleteJob(id: string): boolean {
  return jobs.delete(id);
}
