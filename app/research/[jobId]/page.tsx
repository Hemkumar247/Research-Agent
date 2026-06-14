'use client';

import { use, useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import type { JobResultResponse, Source, Claim, ImageAsset, MethodologyStep } from '@/types/research';

const SOURCE_TYPE_CONFIG = {
  official: { label: 'Official', color: '#62f6b2', bg: 'rgba(98,246,178,.12)', border: 'rgba(98,246,178,.3)' },
  sec_filing: { label: 'SEC Filing', color: '#55e7ff', bg: 'rgba(85,231,255,.12)', border: 'rgba(85,231,255,.3)' },
  analyst: { label: 'Analyst', color: '#9b7cff', bg: 'rgba(155,124,255,.12)', border: 'rgba(155,124,255,.3)' },
  news: { label: 'News', color: '#ffbe6b', bg: 'rgba(255,190,107,.12)', border: 'rgba(255,190,107,.3)' },
  government: { label: 'Government', color: '#55e7ff', bg: 'rgba(85,231,255,.10)', border: 'rgba(85,231,255,.25)' },
  blog: { label: 'Blog', color: '#aeb4d3', bg: 'rgba(174,180,211,.08)', border: 'rgba(174,180,211,.2)' },
  unknown: { label: 'Source', color: '#aeb4d3', bg: 'rgba(255,255,255,.06)', border: 'rgba(255,255,255,.14)' },
};

export default function ResearchResultPage({ params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = use(params);
  const router = useRouter();
  const [result, setResult] = useState<JobResultResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'method' | 'evidence' | 'conflicts' | 'trace'>('method');
  const [expandedSource, setExpandedSource] = useState<string | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  const poll = useCallback(async () => {
    try {
      const res = await fetch(`/api/research/${jobId}`);
      if (!res.ok) throw new Error('Job not found');
      const data: JobResultResponse = await res.json();
      setResult(data);
      setLoading(false);

      if (data.status === 'running') {
        setTimeout(poll, 2000);
      }
    } catch (err) {
      setError(String(err));
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    poll();
  }, [poll]);

  if (error) {
    return (
      <ErrorState message={error} onBack={() => router.push('/')} />
    );
  }

  if (loading || result?.status === 'running') {
    return <LoadingState result={result} />;
  }

  if (!result || result.status === 'failed') {
    return <ErrorState message={result?.error || 'Research failed'} onBack={() => router.push('/')} />;
  }

  const confidence = result.confidence ?? 0;
  const confidencePct = Math.round(confidence * 100);

  // Categorize sources
  const conflictedClaims = (result.claims ?? []).filter(
    (c) => c.conflictsWith && c.conflictsWith.length > 0
  );

  const exportMarkdown = () => {
    const md = generateMarkdown(result);
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `research-${jobId.slice(0, 8)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main style={{ width: 'min(1200px, calc(100% - 36px))', margin: '0 auto', padding: '28px 0 80px', position: 'relative', zIndex: 1 }}>

      {/* Nav */}
      <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 32 }}>
        <button
          onClick={() => router.push('/')}
          className="btn-ghost"
          style={{ padding: '10px 18px', fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}
        >
          ← New Research
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontWeight: 900, letterSpacing: '-0.04em', fontSize: 20 }}>
          <div style={{ width: 36, height: 36, borderRadius: 12, background: 'linear-gradient(135deg, var(--hot), var(--cyan))', display: 'grid', placeItems: 'center', fontSize: 16 }}>✦</div>
          Research Oracle
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={exportMarkdown} className="btn-ghost" style={{ padding: '9px 16px', fontSize: 13 }}>
            ↓ Export .md
          </button>
        </div>
      </nav>

      {/* Query header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ marginBottom: 28 }}
      >
        <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 8, fontFamily: 'var(--font-mono)' }}>RESEARCH QUERY</div>
        <h1 style={{ fontSize: 'clamp(22px, 3vw, 36px)', margin: 0, letterSpacing: '-0.04em', lineHeight: 1.2 }}>
          {result.query}
        </h1>
        {(result.isMock || result.error) && (
          <div style={{ marginTop: 12, padding: '8px 16px', background: 'rgba(255,190,107,.1)', border: '1px solid rgba(255,190,107,.3)', borderRadius: 12, display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--orange)' }}>
            ⚠️ {result.error || 'Demo mode — Add API keys in .env.local for live research'}
          </div>
        )}
      </motion.div>

      {/* Main grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 24 }}>

        {/* Left column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

          {/* ── Final Answer Card ─────────────────────────── */}
          <motion.div
            className="glass"
            style={{ padding: 32 }}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', marginBottom: 20 }}>
              <ConfidenceRing score={confidence} />
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  <span style={{ fontSize: 13, fontFamily: 'var(--font-mono)', color: 'var(--muted)' }}>FINAL ANSWER</span>
                  <span style={{
                    fontSize: 11, padding: '3px 10px', borderRadius: '999px', fontWeight: 700,
                    background: confidence >= 0.7 ? 'rgba(98,246,178,.12)' : confidence >= 0.5 ? 'rgba(85,231,255,.12)' : 'rgba(255,190,107,.12)',
                    color: confidence >= 0.7 ? 'var(--green)' : confidence >= 0.5 ? 'var(--cyan)' : 'var(--orange)',
                    border: `1px solid ${confidence >= 0.7 ? 'rgba(98,246,178,.3)' : confidence >= 0.5 ? 'rgba(85,231,255,.3)' : 'rgba(255,190,107,.3)'}`,
                  }}>
                    {confidencePct}% confidence
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: 16, lineHeight: 1.7, color: '#e8ecff' }}>
                  {result.answer}
                </p>
              </div>
            </div>

            {/* Caveats */}
            {result.caveats && result.caveats.length > 0 && (
              <div style={{ borderTop: '1px solid var(--line)', paddingTop: 16, marginTop: 4 }}>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 10, fontFamily: 'var(--font-mono)', letterSpacing: '0.08em' }}>IMPORTANT CAVEATS</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {result.caveats.map((caveat, i) => (
                    <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                      <span style={{ color: 'var(--orange)', flexShrink: 0, marginTop: 2 }}>⚠</span>
                      <span style={{ color: 'var(--muted)', fontSize: 13, lineHeight: 1.55 }}>{caveat}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>

          {/* ── Source Cards ──────────────────────────────── */}
          <motion.div
            className="glass"
            style={{ padding: 28 }}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <h2 style={{ margin: 0, fontSize: 18, letterSpacing: '-0.03em' }}>Sources Analyzed</h2>
              <span style={{ fontSize: 12, color: 'var(--muted)' }}>{result.sources?.length ?? 0} sources</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {(result.sources ?? []).map((source) => (
                <SourceCard
                  key={source.id}
                  source={source}
                  claims={(result.claims ?? []).filter((c) => c.sourceId === source.id)}
                  expanded={expandedSource === source.id}
                  onToggle={() => setExpandedSource(expandedSource === source.id ? null : source.id)}
                />
              ))}
            </div>
          </motion.div>

          {/* ── Evidence Tabs ─────────────────────────────── */}
          <motion.div
            className="glass"
            style={{ padding: 28 }}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <h2 style={{ margin: '0 0 16px', fontSize: 18, letterSpacing: '-0.03em' }}>Evidence & Methodology</h2>

            <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
              {(['method', 'evidence', 'conflicts', 'trace'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`tab-btn ${activeTab === tab ? 'active' : ''}`}
                  style={{ flex: '0 1 auto', padding: '10px 16px' }}
                >
                  {tab === 'method' ? '📋 Method' : tab === 'evidence' ? '🔍 Evidence' : tab === 'conflicts' ? `⚡ Conflicts (${conflictedClaims.length})` : '🔌 API Trace'}
                </button>
              ))}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                {activeTab === 'method' && <MethodologyTab steps={result.methodology ?? []} />}
                {activeTab === 'evidence' && <EvidenceTab claims={result.claims ?? []} sources={result.sources ?? []} />}
                {activeTab === 'conflicts' && <ConflictsTab claims={result.claims ?? []} sources={result.sources ?? []} />}
                {activeTab === 'trace' && <ApiTraceTab jobId={jobId} />}
              </motion.div>
            </AnimatePresence>
          </motion.div>
        </div>

        {/* Right column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

          {/* ── Image Gallery ──────────────────────────────── */}
          {result.images && result.images.length > 0 && (
            <motion.div
              className="glass"
              style={{ padding: 20 }}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15 }}
            >
              <h3 style={{ margin: '0 0 14px', fontSize: 16, letterSpacing: '-0.02em' }}>Image Gallery</h3>
              <ImageGallery images={result.images} activeIndex={activeImageIndex} onSelect={setActiveImageIndex} />
            </motion.div>
          )}

          {/* ── Quick Stats ────────────────────────────────── */}
          <motion.div
            className="glass"
            style={{ padding: 20 }}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.25 }}
          >
            <h3 style={{ margin: '0 0 14px', fontSize: 16, letterSpacing: '-0.02em' }}>Research Summary</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {[
                { label: 'Sources', value: result.sources?.length ?? 0 },
                { label: 'Claims', value: result.claims?.length ?? 0 },
                { label: 'Conflicts', value: conflictedClaims.length },
                { label: 'Confidence', value: `${confidencePct}%` },
              ].map((stat) => (
                <div key={stat.label} style={{ padding: '14px 16px', background: 'rgba(0,0,0,.2)', borderRadius: 16, border: '1px solid var(--line)' }}>
                  <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: '-0.04em' }}>{stat.value}</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>{stat.label}</div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* ── Source Type Breakdown ──────────────────────── */}
          <motion.div
            className="glass"
            style={{ padding: 20 }}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.35 }}
          >
            <h3 style={{ margin: '0 0 14px', fontSize: 16, letterSpacing: '-0.02em' }}>Source Breakdown</h3>
            {Object.entries(
              (result.sources ?? []).reduce<Record<string, number>>((acc, s) => {
                acc[s.sourceType] = (acc[s.sourceType] ?? 0) + 1;
                return acc;
              }, {})
            ).map(([type, count]) => {
              const cfg = SOURCE_TYPE_CONFIG[type as keyof typeof SOURCE_TYPE_CONFIG] ?? SOURCE_TYPE_CONFIG.unknown;
              const maxCount = Math.max(...(result.sources ?? []).map(() => 1));
              return (
                <div key={type} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                  <span style={{ fontSize: 11, padding: '3px 10px', borderRadius: '999px', background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}`, fontWeight: 700, minWidth: 80, textAlign: 'center' }}>
                    {cfg.label}
                  </span>
                  <div style={{ flex: 1, height: 6, background: 'rgba(255,255,255,.08)', borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${(count / maxCount) * 100}%`, background: cfg.color, borderRadius: 4, transition: 'width 0.8s ease' }} />
                  </div>
                  <span style={{ fontSize: 12, color: 'var(--muted)', fontFamily: 'var(--font-mono)', minWidth: 20 }}>{count}</span>
                </div>
              );
            })}
          </motion.div>
        </div>
      </div>
    </main>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function ConfidenceRing({ score }: { score: number }) {
  const r = 30;
  const circumference = 2 * Math.PI * r;
  const offset = circumference * (1 - score);
  const pct = Math.round(score * 100);
  const color = score >= 0.7 ? 'var(--green)' : score >= 0.5 ? 'var(--cyan)' : 'var(--orange)';

  return (
    <div style={{ flexShrink: 0 }}>
      <svg width={72} height={72} viewBox="0 0 72 72">
        <circle cx={36} cy={36} r={r} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth={5} />
        <motion.circle
          cx={36} cy={36} r={r} fill="none" stroke={color} strokeWidth={5}
          strokeDasharray={circumference}
          strokeLinecap="round"
          transform="rotate(-90 36 36)"
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
        />
        <text x={36} y={40} textAnchor="middle" fill="white" fontSize={13} fontWeight="900" fontFamily="var(--font-mono)">{pct}</text>
      </svg>
    </div>
  );
}

function SourceCard({ source, claims, expanded, onToggle }: {
  source: Source;
  claims: Claim[];
  expanded: boolean;
  onToggle: () => void;
}) {
  const cfg = SOURCE_TYPE_CONFIG[source.sourceType] ?? SOURCE_TYPE_CONFIG.unknown;
  const score = Math.round(source.authorityScore * 100);

  return (
    <div className="source-card" style={{ cursor: 'pointer' }} onClick={onToggle}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
        {/* Logo or initial */}
        <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(255,255,255,.08)', display: 'grid', placeItems: 'center', fontSize: 14, flexShrink: 0, overflow: 'hidden' }}>
          {source.brandLogo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={source.brandLogo} alt={source.domain} style={{ width: 28, height: 28, objectFit: 'contain' }} />
          ) : (
            source.domain[0].toUpperCase()
          )}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 14, fontWeight: 600, color: 'white' }}>{source.title.length > 60 ? source.title.slice(0, 60) + '…' : source.title}</span>
            <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: '999px', background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}`, fontWeight: 700, flexShrink: 0 }}>
              {cfg.label}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 12, color: 'var(--muted)', fontFamily: 'var(--font-mono)' }}>{source.domain}</span>
            <span style={{ fontSize: 11, color: score >= 80 ? 'var(--green)' : score >= 60 ? 'var(--cyan)' : 'var(--orange)' }}>
              {score}% authority
            </span>
            {claims.length > 0 && <span style={{ fontSize: 11, color: 'var(--muted)' }}>{claims.length} claim{claims.length !== 1 ? 's' : ''}</span>}
          </div>
        </div>

        <div style={{ fontSize: 16, color: 'var(--muted)', flexShrink: 0, transform: expanded ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s' }}>›</div>
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            style={{ overflow: 'hidden' }}
          >
            <div style={{ borderTop: '1px solid var(--line)', marginTop: 14, paddingTop: 14 }}>
              <p style={{ margin: '0 0 12px', fontSize: 13, color: 'var(--muted)', lineHeight: 1.55 }}>{source.description}</p>

              {claims.length > 0 && (
                <div>
                  <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 8, fontFamily: 'var(--font-mono)', letterSpacing: '0.06em' }}>EXTRACTED CLAIMS</div>
                  {claims.map((claim) => (
                    <div key={claim.id} style={{ padding: '10px 12px', background: 'rgba(0,0,0,.2)', borderRadius: 12, marginBottom: 8, borderLeft: `3px solid ${claim.conflictsWith?.length ? 'var(--orange)' : 'var(--green)'}` }}>
                      {claim.value !== undefined && (
                        <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>
                          {typeof claim.value === 'number' ? claim.value.toLocaleString() : claim.value} {claim.unit}
                          {claim.timeframe && <span style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 400, marginLeft: 8 }}>{claim.timeframe}</span>}
                        </div>
                      )}
                      <div style={{ fontSize: 12, color: 'var(--muted)', fontStyle: 'italic', lineHeight: 1.55 }}>"{claim.quote}"</div>
                      <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 6 }}>Confidence: {Math.round(claim.confidence * 100)}%{claim.conflictsWith?.length ? ' · ⚡ Conflicts with other sources' : ''}</div>
                    </div>
                  ))}
                </div>
              )}

              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--cyan)', textDecoration: 'none', marginTop: 4 }}
              >
                Open source ↗
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ImageGallery({ images, activeIndex, onSelect }: {
  images: ImageAsset[];
  activeIndex: number;
  onSelect: (i: number) => void;
}) {
  return (
    <div>
      <div style={{ borderRadius: 16, overflow: 'hidden', height: 200, marginBottom: 10, border: '1px solid var(--line)' }}>
        <AnimatePresence mode="wait">
          <motion.img
            key={activeIndex}
            src={images[activeIndex]?.url}
            alt={images[activeIndex]?.alt}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </AnimatePresence>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        {images.slice(0, 4).map((img, i) => (
          <div
            key={i}
            onClick={() => onSelect(i)}
            style={{ flex: 1, height: 56, borderRadius: 10, overflow: 'hidden', cursor: 'pointer', border: `2px solid ${activeIndex === i ? 'var(--cyan)' : 'var(--line)'}`, transition: 'border-color 0.2s' }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img.url} alt={img.alt} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
        ))}
      </div>
    </div>
  );
}

function MethodologyTab({ steps }: { steps: MethodologyStep[] }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {steps.map((step) => (
        <div key={step.step} style={{ display: 'grid', gridTemplateColumns: '24px 1fr auto', gap: 12, alignItems: 'flex-start' }}>
          <div style={{ width: 24, height: 24, borderRadius: 8, background: step.status === 'completed' ? 'rgba(98,246,178,.15)' : step.status === 'running' ? 'rgba(85,231,255,.15)' : step.status === 'failed' ? 'rgba(255,111,145,.15)' : 'rgba(255,255,255,.06)', display: 'grid', placeItems: 'center', fontSize: 10, color: step.status === 'completed' ? 'var(--green)' : step.status === 'running' ? 'var(--cyan)' : step.status === 'failed' ? 'var(--danger)' : 'var(--muted)', fontWeight: 900 }}>
            {step.status === 'completed' ? '✓' : step.status === 'running' ? '◉' : step.status === 'failed' ? '✗' : step.step}
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600, color: step.status === 'pending' ? 'var(--muted)' : 'white' }}>{step.label}</div>
            <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{step.description}</div>
          </div>
          {step.durationMs && (
            <span style={{ fontSize: 11, color: 'var(--muted)', fontFamily: 'var(--font-mono)', whiteSpace: 'nowrap' }}>
              {step.durationMs}ms
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

function EvidenceTab({ claims, sources }: { claims: Claim[]; sources: Source[] }) {
  const sourcesById = new Map(sources.map((s) => [s.id, s]));

  if (claims.length === 0) {
    return <div style={{ color: 'var(--muted)', fontSize: 14 }}>No quantitative claims extracted from this query.</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {claims.map((claim) => {
        const source = sourcesById.get(claim.sourceId);
        const cfg = SOURCE_TYPE_CONFIG[source?.sourceType ?? 'unknown'];
        return (
          <div key={claim.id} style={{ padding: '14px 16px', background: 'rgba(0,0,0,.2)', borderRadius: 14, border: `1px solid ${claim.conflictsWith?.length ? 'rgba(255,190,107,.25)' : 'var(--line)'}` }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 8 }}>
              <div style={{ fontWeight: 700, fontSize: 16 }}>
                {claim.value !== undefined ? (
                  <>{typeof claim.value === 'number' ? claim.value.toLocaleString() : claim.value} {claim.unit}</>
                ) : (
                  <span style={{ color: 'var(--muted)' }}>No specific value</span>
                )}
                {claim.timeframe && <span style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 400, marginLeft: 10 }}>{claim.timeframe}</span>}
              </div>
              <span style={{ fontSize: 11, padding: '3px 10px', borderRadius: '999px', background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}`, fontWeight: 700, flexShrink: 0 }}>
                {cfg.label}
              </span>
            </div>
            <div style={{ fontSize: 13, color: 'var(--muted)', fontStyle: 'italic', lineHeight: 1.6, borderLeft: '3px solid rgba(255,255,255,.1)', paddingLeft: 12, marginBottom: 8 }}>
              "{claim.quote}"
            </div>
            <div style={{ display: 'flex', gap: 16, fontSize: 11, color: 'var(--muted)' }}>
              <span>{source?.domain ?? 'Unknown source'}</span>
              <span>Confidence: {Math.round(claim.confidence * 100)}%</span>
              {claim.conflictsWith?.length ? <span style={{ color: 'var(--orange)' }}>⚡ Conflict detected</span> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ConflictsTab({ claims, sources }: { claims: Claim[]; sources: Source[] }) {
  const sourcesById = new Map(sources.map((s) => [s.id, s]));
  const conflictedClaims = claims.filter((c) => c.conflictsWith && c.conflictsWith.length > 0);

  if (conflictedClaims.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '24px 0' }}>
        <div style={{ fontSize: 32, marginBottom: 8 }}>✅</div>
        <div style={{ color: 'var(--green)', fontWeight: 700, marginBottom: 4 }}>No major conflicts detected</div>
        <div style={{ color: 'var(--muted)', fontSize: 13 }}>Sources are in broad agreement on this topic.</div>
      </div>
    );
  }

  return (
    <div>
      <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 16 }}>
        {conflictedClaims.length} claim{conflictedClaims.length !== 1 ? 's' : ''} show significant variation across sources. This is common when official data is not disclosed and estimates come from different methodologies.
      </p>
      {conflictedClaims.map((claim) => {
        const source = sourcesById.get(claim.sourceId);
        const conflicting = claims.filter((c) => claim.conflictsWith?.includes(c.id));
        return (
          <div key={claim.id} style={{ padding: '16px', background: 'rgba(255,190,107,.06)', borderRadius: 14, border: '1px solid rgba(255,190,107,.2)', marginBottom: 12 }}>
            <div style={{ fontSize: 13, color: 'var(--orange)', fontWeight: 700, marginBottom: 8 }}>
              ⚡ Conflicting claim from {source?.domain}
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 4 }}>
              {typeof claim.value === 'number' ? claim.value.toLocaleString() : claim.value} {claim.unit}
            </div>
            <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 12 }}>vs.</div>
            {conflicting.map((other) => {
              const otherSrc = sourcesById.get(other.sourceId);
              return (
                <div key={other.id} style={{ fontSize: 14, color: '#e8ecff' }}>
                  {typeof other.value === 'number' ? other.value.toLocaleString() : other.value} {other.unit} — <span style={{ color: 'var(--muted)' }}>{otherSrc?.domain}</span>
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

function ApiTraceTab({ jobId }: { jobId: string }) {
  const calls = [
    { method: 'POST', endpoint: '/web/search', desc: 'Search + scrape results for research queries', status: '200 OK' },
    { method: 'GET', endpoint: '/web/scrape/markdown', desc: 'Individual URL scraping to clean markdown', status: '200 OK' },
    { method: 'GET', endpoint: '/brand', desc: 'Brand logos and metadata by domain', status: '200 OK' },
    { method: 'GET', endpoint: '/web/scrape/images', desc: 'Extract image assets from pages', status: '200 OK' },
    { method: 'GET', endpoint: '/web/scrape/screenshot', desc: 'Capture page screenshot (balanced/deep)', status: '200 OK' },
  ];

  return (
    <div>
      <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 12, fontFamily: 'var(--font-mono)' }}>
        Job ID: {jobId} · Context.dev API calls (server-side only, key never exposed)
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {calls.map((call, i) => (
          <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '10px 12px', background: 'rgba(0,0,0,.2)', borderRadius: 10 }}>
            <span style={{ fontSize: 10, padding: '2px 7px', borderRadius: 6, background: call.method === 'POST' ? 'rgba(155,124,255,.2)' : 'rgba(85,231,255,.15)', color: call.method === 'POST' ? 'var(--hot)' : 'var(--cyan)', fontFamily: 'var(--font-mono)', fontWeight: 700, flexShrink: 0 }}>{call.method}</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'white' }}>api.context.dev/v1{call.endpoint}</div>
              <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>{call.desc}</div>
            </div>
            <span style={{ fontSize: 11, color: 'var(--green)', flexShrink: 0 }}>{call.status}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Loading State ─────────────────────────────────────────────────────────────

function LoadingState({ result }: { result: JobResultResponse | null }) {
  const steps = result?.methodology ?? [];

  return (
    <main style={{ width: 'min(800px, calc(100% - 36px))', margin: '0 auto', padding: '80px 0', position: 'relative', zIndex: 1, textAlign: 'center' }}>
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
        style={{ width: 60, height: 60, borderRadius: '50%', border: '3px solid transparent', borderTopColor: 'var(--cyan)', margin: '0 auto 24px' }}
      />
      <h1 style={{ fontSize: 28, letterSpacing: '-0.05em', marginBottom: 8 }}>Researching your question…</h1>
      <p style={{ color: 'var(--muted)', marginBottom: 40 }}>The agent is searching, scraping, and analyzing sources in real-time.</p>

      {steps.length > 0 && (
        <div className="glass" style={{ padding: 24, textAlign: 'left' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {steps.map((step) => (
              <div key={step.step} className={`pipeline-step ${step.status === 'completed' ? 'completed' : step.status === 'running' ? 'active' : ''}`}>
                <div className="step-num">{String(step.step).padStart(2, '0')}</div>
                <div>
                  <strong style={{ display: 'block', fontSize: 14 }}>{step.label}</strong>
                  <small style={{ color: 'var(--muted)' }}>{step.description}</small>
                </div>
                <div>
                  {step.status === 'completed' ? (
                    <span style={{ color: 'var(--green)', fontWeight: 900 }}>✓</span>
                  ) : step.status === 'running' ? (
                    <span className="loading-dots" style={{ color: 'var(--cyan)' }}>
                      <span>.</span><span>.</span><span>.</span>
                    </span>
                  ) : (
                    <span style={{ color: 'var(--muted)', fontSize: 12 }}>···</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </main>
  );
}

// ── Error State ───────────────────────────────────────────────────────────────

function ErrorState({ message, onBack }: { message: string; onBack: () => void }) {
  return (
    <main style={{ width: 'min(600px, calc(100% - 36px))', margin: '0 auto', padding: '80px 0', position: 'relative', zIndex: 1, textAlign: 'center' }}>
      <div style={{ fontSize: 48, marginBottom: 16 }}>⚠️</div>
      <h1 style={{ fontSize: 28, letterSpacing: '-0.05em', marginBottom: 8, color: 'var(--danger)' }}>Research Failed</h1>
      <p style={{ color: 'var(--muted)', marginBottom: 32 }}>{message}</p>
      <button onClick={onBack} className="btn-primary" style={{ padding: '14px 28px', fontSize: 16 }}>
        ← Try Another Query
      </button>
    </main>
  );
}

// ── Utilities ─────────────────────────────────────────────────────────────────

function generateMarkdown(result: JobResultResponse): string {
  const date = new Date().toISOString().split('T')[0];
  let md = `# Research Report: ${result.query}\n\n`;
  md += `*Generated: ${date} | Confidence: ${Math.round((result.confidence ?? 0) * 100)}%*\n\n`;
  md += `## Answer\n\n${result.answer}\n\n`;

  if (result.caveats?.length) {
    md += `## Caveats\n\n${result.caveats.map((c) => `- ⚠️ ${c}`).join('\n')}\n\n`;
  }

  if (result.sources?.length) {
    md += `## Sources\n\n`;
    result.sources.forEach((s, i) => {
      md += `${i + 1}. **[${s.title}](${s.url})** — ${s.sourceType} (${Math.round(s.authorityScore * 100)}% authority)\n`;
    });
    md += '\n';
  }

  if (result.claims?.length) {
    md += `## Extracted Claims\n\n`;
    result.claims.forEach((c) => {
      const src = result.sources?.find((s) => s.id === c.sourceId);
      md += `- **${c.value} ${c.unit ?? ''}** (${c.timeframe ?? 'unknown period'}) — ${src?.domain ?? 'unknown'}\n`;
      md += `  > "${c.quote}"\n\n`;
    });
  }

  return md;
}
