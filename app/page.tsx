'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';

const EXAMPLE_PROMPTS = [
  'How many AirPods were sold this year?',
  'How many Tesla Model Y units were sold globally in 2024?',
  'What is the current global market size of AI wearables?',
  'How many Stanley cups were sold after TikTok went viral?',
  'What is Apple\'s revenue from services in 2024?',
  'How many ChatGPT users are there in 2024?',
];

const PIPELINE_STEPS = [
  { label: 'Interpret Query', desc: 'Detect metric, timeframe, geography, entities' },
  { label: 'Discover Sources', desc: 'Search official pages, filings, reports, news' },
  { label: 'Context Scrape', desc: 'Convert URLs into clean markdown via Context.dev' },
  { label: 'Extract Facts', desc: 'Pull numbers, dates, units, source snippets' },
  { label: 'Verify Conflicts', desc: 'Compare claims and assign confidence scores' },
  { label: 'Return Report', desc: 'Answer, citations, images, and caveats' },
];

const STATS = [
  { label: 'sources scanned', value: '12' },
  { label: 'images found', value: '4' },
  { label: 'conflicts checked', value: '3' },
  { label: 'confidence', value: '87%' },
];

export default function HomePage() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('How many AirPods were sold this year?');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState<'fast' | 'balanced' | 'deep'>('balanced');
  const [pipelineStep, setPipelineStep] = useState(6);
  const [animating, setAnimating] = useState(false);
  const [stats, setStats] = useState(STATS);

  // Animate pipeline on mount
  useEffect(() => {
    setPipelineStep(0);
    let i = 0;
    const interval = setInterval(() => {
      i++;
      setPipelineStep(i);
      if (i >= PIPELINE_STEPS.length) clearInterval(interval);
    }, 300);
    return () => clearInterval(interval);
  }, []);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!query.trim() || isSubmitting) return;

    setError('');
    setIsSubmitting(true);
    setAnimating(true);

    // Animate pipeline
    setPipelineStep(0);
    let step = 0;
    const stepInterval = setInterval(() => {
      step++;
      setPipelineStep(step);
    }, 200);

    // Animate stats
    const targetStats = [
      { label: 'sources scanned', value: '18' },
      { label: 'images found', value: '7' },
      { label: 'conflicts checked', value: '5' },
      { label: 'confidence', value: '91%' },
    ];
    targetStats.forEach((stat, idx) => {
      setTimeout(() => {
        setStats((prev) => prev.map((s, i) => (i === idx ? stat : s)));
      }, 240 + idx * 160);
    });

    try {
      const res = await fetch('/api/research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: query.trim(), mode }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to start research');
      }

      const { jobId } = await res.json();
      clearInterval(stepInterval);
      setPipelineStep(PIPELINE_STEPS.length);
      router.push(`/research/${jobId}`);
    } catch (err) {
      clearInterval(stepInterval);
      setError(String(err).replace('Error: ', ''));
      setIsSubmitting(false);
      setAnimating(false);
    }
  };

  const setExampleQuery = (q: string) => {
    setQuery(q);
    inputRef.current?.focus();
  };

  return (
    <main style={{ width: 'min(1200px, calc(100% - 36px))', margin: '0 auto', padding: '28px 0 60px', position: 'relative', zIndex: 1 }}>
      {/* ── Nav ─────────────────────────────────────────────── */}
      <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '44px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontWeight: 900, letterSpacing: '-0.04em', fontSize: 22 }}>
          <div style={{ width: 42, height: 42, borderRadius: 15, background: 'linear-gradient(135deg, var(--hot), var(--cyan))', display: 'grid', placeItems: 'center', boxShadow: '0 18px 46px rgba(85,231,255,.18)', fontSize: 20 }}>✦</div>
          Research Oracle
        </div>
        <div style={{ display: 'flex', gap: 10, background: 'rgba(255,255,255,.06)', padding: '7px', border: '1px solid var(--line)', borderRadius: '999px', backdropFilter: 'blur(16px)' }}>
          {['Discover', 'Sources', 'Settings'].map((item) => (
            <span
              key={item}
              onClick={() => item === 'Settings' && router.push('/settings')}
              style={{ padding: '9px 14px', borderRadius: '999px', color: item === 'Discover' ? 'white' : 'var(--muted)', fontSize: 13, cursor: 'pointer', background: item === 'Discover' ? 'rgba(255,255,255,.12)' : 'transparent' }}
            >
              {item}
            </span>
          ))}
        </div>
      </nav>

      {/* ── Hero Section ────────────────────────────────────── */}
      <section style={{ display: 'grid', gridTemplateColumns: '1.08fr .92fr', gap: 26, alignItems: 'stretch', marginBottom: 26 }}>

        {/* Left: Search card */}
        <motion.div
          className="glass"
          style={{ padding: 38, position: 'relative', overflow: 'hidden' }}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        >
          {/* Live badge */}
          <div style={{ display: 'inline-flex', gap: 8, alignItems: 'center', border: '1px solid rgba(98,246,178,.35)', background: 'rgba(98,246,178,.1)', color: '#caffea', borderRadius: '999px', padding: '9px 13px', fontSize: 13, fontWeight: 700, marginBottom: 20 }}>
            <div className="pulse-dot" style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--green)' }} />
            Context.dev powered research agent
          </div>

          <h1 style={{ fontSize: 'clamp(42px, 5.5vw, 78px)', lineHeight: 0.93, margin: '0 0 18px', letterSpacing: '-0.08em' }}>
            Ask anything. Get{' '}
            <span className="text-gradient">evidence-backed</span>{' '}
            answers.
          </h1>

          <p style={{ color: 'var(--muted)', fontSize: 17, lineHeight: 1.65, maxWidth: 680, margin: '0 0 30px' }}>
            Drop a messy research question. The agent finds trustworthy sources, scrapes clean content via Context.dev, extracts numbers, compares conflicts, and returns a confidence-scored answer with citations.
          </p>

          {/* Search box */}
          <form onSubmit={handleSubmit}>
            <div className="search-glow" style={{ display: 'flex', gap: 12, padding: 10, background: 'rgba(0,0,0,.28)', border: '1px solid var(--line)', borderRadius: 24 }}>
              <input
                ref={inputRef}
                id="research-query"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ask a research question..."
                disabled={isSubmitting}
                style={{ flex: 1, background: 'transparent', border: 0, color: 'white', outline: 0, fontSize: 16, padding: '4px 12px', fontFamily: 'var(--font-body)' }}
              />
              <button
                type="submit"
                disabled={isSubmitting || !query.trim()}
                className="btn-primary"
                style={{ padding: '14px 22px', fontSize: 15, whiteSpace: 'nowrap' }}
              >
                {isSubmitting ? (
                  <span className="loading-dots">
                    Researching<span>.</span><span>.</span><span>.</span>
                  </span>
                ) : 'Run Research'}
              </button>
            </div>

            {/* Mode selector */}
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              {(['fast', 'balanced', 'deep'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className="btn-ghost"
                  style={{
                    padding: '7px 14px',
                    fontSize: 12,
                    textTransform: 'capitalize',
                    background: mode === m ? 'rgba(85,231,255,.12)' : 'rgba(255,255,255,.06)',
                    borderColor: mode === m ? 'rgba(85,231,255,.4)' : 'var(--line)',
                    color: mode === m ? 'var(--cyan)' : 'var(--muted)',
                  }}
                >
                  {m === 'fast' ? '⚡' : m === 'balanced' ? '⚖️' : '🔬'} {m}
                </button>
              ))}
              <span style={{ color: 'var(--muted)', fontSize: 11, display: 'flex', alignItems: 'center', marginLeft: 4 }}>research depth</span>
            </div>
          </form>

          {/* Error */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                style={{ marginTop: 12, padding: '12px 16px', background: 'rgba(255,111,145,.1)', border: '1px solid rgba(255,111,145,.3)', borderRadius: 14, color: 'var(--danger)', fontSize: 13 }}
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Example chips */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 18 }}>
            {EXAMPLE_PROMPTS.slice(1, 4).map((prompt) => (
              <button
                key={prompt}
                onClick={() => setExampleQuery(prompt)}
                className="btn-ghost"
                style={{ padding: '9px 12px', fontSize: 12, lineHeight: 1.4 }}
              >
                {prompt.length > 40 ? prompt.slice(0, 40) + '…' : prompt}
              </button>
            ))}
          </div>
        </motion.div>

        {/* Right: Stats sidebar */}
        <motion.aside
          className="glass"
          style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 16 }}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1, ease: 'easeOut' }}
        >
          {/* Quality score card */}
          <div style={{ padding: 20, borderRadius: 24, background: 'rgba(0,0,0,.2)', border: '1px solid var(--line)' }}>
            <h3 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 700 }}>Research quality score</h3>
            <p style={{ margin: 0, color: 'var(--muted)', fontSize: 13, lineHeight: 1.55 }}>Multi-source verification, authority weighting, recency, and data consistency are calculated before generating the final answer.</p>
            <div style={{ height: 10, background: 'rgba(255,255,255,.08)', borderRadius: 20, marginTop: 16, overflow: 'hidden' }}>
              <div className="meter-fill" style={{ height: '100%', width: '83%', background: 'linear-gradient(90deg, var(--green), var(--cyan), var(--hot))', borderRadius: 20 }} />
            </div>
          </div>

          {/* Stats grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            {stats.map((stat, i) => (
              <motion.div
                key={stat.label}
                style={{ padding: 18, borderRadius: 22, background: 'rgba(255,255,255,.07)', border: '1px solid var(--line)' }}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
              >
                <div style={{ fontSize: 26, fontWeight: 900, letterSpacing: '-0.04em' }}>{stat.value}</div>
                <span style={{ display: 'block', color: 'var(--muted)', fontSize: 12, marginTop: 5 }}>{stat.label}</span>
              </motion.div>
            ))}
          </div>

          {/* Source mix card */}
          <div style={{ padding: 20, borderRadius: 24, background: 'rgba(0,0,0,.2)', border: '1px solid var(--line)' }}>
            <h3 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 700 }}>Source authority ranking</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
              {[
                { label: 'SEC filings / official reports', color: 'var(--green)', score: '98%' },
                { label: 'Analyst / research firms', color: 'var(--cyan)', score: '82%' },
                { label: 'Reputable news', color: 'var(--hot)', score: '65%' },
                { label: 'Blogs / community', color: 'var(--muted)', score: '35%' },
              ].map((src) => (
                <div key={src.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--muted)', fontSize: 12 }}>{src.label}</span>
                  <span style={{ color: src.color, fontSize: 12, fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{src.score}</span>
                </div>
              ))}
            </div>
          </div>
        </motion.aside>
      </section>

      {/* ── Pipeline + Preview ───────────────────────────────── */}
      <section style={{ display: 'grid', gridTemplateColumns: '.82fr 1.18fr', gap: 26 }}>

        {/* Agent pipeline */}
        <motion.div
          className="glass"
          style={{ padding: 24 }}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
            <h2 style={{ margin: 0, fontSize: 19, letterSpacing: '-0.03em' }}>Agent pipeline</h2>
            <span style={{ fontSize: 11, color: '#dce0ff', border: '1px solid var(--line)', borderRadius: '999px', padding: '7px 10px', background: 'rgba(255,255,255,.06)' }}>live simulation</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {PIPELINE_STEPS.map((step, i) => {
              const isDone = pipelineStep > i;
              const isActive = pipelineStep === i;
              return (
                <motion.div
                  key={step.label}
                  className={`pipeline-step ${isDone ? 'completed' : isActive ? 'active' : ''}`}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: i * 0.05 }}
                >
                  <div className="step-num">{String(i + 1).padStart(2, '0')}</div>
                  <div>
                    <strong style={{ display: 'block', fontSize: 14 }}>{step.label}</strong>
                    <small style={{ color: 'var(--muted)' }}>{step.desc}</small>
                  </div>
                  <div style={{ fontSize: 16 }}>
                    {isDone ? (
                      <span style={{ color: 'var(--green)', fontWeight: 900 }}>✓</span>
                    ) : isActive ? (
                      <span className="loading-dots" style={{ color: 'var(--cyan)' }}>
                        <span>.</span><span>.</span><span>.</span>
                      </span>
                    ) : (
                      <span style={{ color: 'var(--muted)', fontSize: 12 }}>···</span>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>

        {/* Answer preview */}
        <motion.div
          className="glass"
          style={{ padding: 24 }}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
            <h2 style={{ margin: 0, fontSize: 19, letterSpacing: '-0.03em' }}>Answer preview</h2>
            <span style={{ fontSize: 11, color: '#dce0ff', border: '1px solid var(--line)', borderRadius: '999px', padding: '7px 10px', background: 'rgba(255,255,255,.06)' }}>auditable</span>
          </div>

          <ResultPreview />
        </motion.div>
      </section>
    </main>
  );
}

function ResultPreview() {
  const [activeTab, setActiveTab] = useState(0);

  const tabs = [
    {
      label: 'Method',
      content: 'Search web → select authoritative URLs → scrape via Context.dev → extract structured facts → reconcile conflicts → generate answer with citations and images.',
    },
    {
      label: 'Evidence',
      content: 'Every final number is attached to source URL, scraped quote/snippet, publication date, source type, and confidence weight. No numbers are invented.',
    },
    {
      label: 'API Trace',
      content: 'Context.dev calls: POST /web/search (search + scrape), GET /web/scrape/markdown (individual pages), GET /brand (logos), GET /web/scrape/images (visuals). All calls are server-side only.',
    },
  ];

  return (
    <div style={{ padding: 24, borderRadius: 26, background: 'linear-gradient(180deg,rgba(255,255,255,.1),rgba(255,255,255,.04))', border: '1px solid var(--line)' }}>
      {/* Top: image + answer */}
      <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', marginBottom: 16 }}>
        <div style={{ width: 86, height: 86, borderRadius: 22, background: 'linear-gradient(135deg,rgba(255,255,255,.14),rgba(85,231,255,.2))', flexShrink: 0, overflow: 'hidden', border: '1px solid var(--line)' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?auto=format&fit=crop&w=200&q=80"
            alt="Research preview"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </div>
        <div>
          <h2 style={{ fontSize: 28, margin: '0 0 6px', letterSpacing: '-0.05em' }}>Estimated result</h2>
          <p style={{ color: 'var(--muted)', lineHeight: 1.55, margin: 0, fontSize: 13 }}>
            For Apple AirPods: analyst estimates put global 2024 shipments at <strong style={{ color: 'white' }}>88–100 million units</strong>. Apple does not disclose exact AirPods unit sales.
          </p>
        </div>
      </div>

      {/* Confidence indicator */}
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 16 }}>
        <svg width={48} height={48} viewBox="0 0 48 48">
          <circle cx={24} cy={24} r={20} fill="none" stroke="rgba(255,255,255,.1)" strokeWidth={4} />
          <circle cx={24} cy={24} r={20} fill="none" stroke="var(--green)" strokeWidth={4}
            strokeDasharray={`${2 * Math.PI * 20 * 0.73} ${2 * Math.PI * 20 * 0.27}`}
            strokeDashoffset={2 * Math.PI * 20 * 0.25}
            strokeLinecap="round" />
          <text x={24} y={28} textAnchor="middle" fill="white" fontSize={11} fontWeight="900" fontFamily="var(--font-mono)">73</text>
        </svg>
        <div>
          <strong style={{ display: 'block', fontSize: 14 }}>73% Confidence</strong>
          <span style={{ color: 'var(--muted)', fontSize: 12 }}>Analyst estimates only — Apple doesn't disclose exact AirPods unit sales</span>
        </div>
      </div>

      {/* Source types */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10, marginBottom: 16 }}>
        {[
          { label: 'Official / filing', sub: 'Highest weight', type: 'official' },
          { label: 'Analyst estimate', sub: 'Medium-high', type: 'analyst' },
          { label: 'News / article', sub: 'Corroboration', type: 'news' },
        ].map((src) => (
          <div key={src.label} className={`source-card badge-${src.type}`} style={{ padding: '12px 14px' }}>
            <strong style={{ fontSize: 13, display: 'block' }}>{src.label}</strong>
            <span style={{ fontSize: 12, color: 'var(--muted)' }}>{src.sub}</span>
          </div>
        ))}
      </div>

      {/* Image gallery */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.25fr .75fr', gap: 10, marginBottom: 16, height: 120 }}>
        <div className="image-card">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="https://images.unsplash.com/photo-1588423771073-b8903fbb85b5?auto=format&fit=crop&w=600&q=80" alt="AirPods" />
          <div style={{ position: 'absolute', left: 10, bottom: 10, padding: '5px 10px', borderRadius: '999px', background: 'rgba(0,0,0,.48)', fontSize: 11 }}>Product image</div>
        </div>
        <div className="image-card">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="https://images.unsplash.com/photo-1603351154351-5e2d0600bb77?auto=format&fit=crop&w=300&q=80" alt="Market chart" />
          <div style={{ position: 'absolute', left: 10, bottom: 10, padding: '5px 10px', borderRadius: '999px', background: 'rgba(0,0,0,.48)', fontSize: 11 }}>Market data</div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        {tabs.map((tab, i) => (
          <button
            key={tab.label}
            onClick={() => setActiveTab(i)}
            className={`tab-btn ${activeTab === i ? 'active' : ''}`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2 }}
          style={{ padding: 16, borderRadius: 16, background: 'rgba(0,0,0,.2)', border: '1px solid var(--line)', color: '#d9ddff', lineHeight: 1.55, fontSize: 13 }}
        >
          {tabs[activeTab].content}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
