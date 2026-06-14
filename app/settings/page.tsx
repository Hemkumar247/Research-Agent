'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';

const CONTEXT_DEV_DOCS = 'https://docs.context.dev';

export default function SettingsPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'fast' | 'balanced' | 'deep'>('balanced');
  const [excludeBlogs, setExcludeBlogs] = useState(false);
  const [preferOfficial, setPreferOfficial] = useState(true);

  // Read env status from the client
  const contextDevConfigured = false; // Will be shown based on real check
  const geminiConfigured = false;

  return (
    <main style={{ width: 'min(900px, calc(100% - 36px))', margin: '0 auto', padding: '28px 0 80px', position: 'relative', zIndex: 1 }}>
      {/* Nav */}
      <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 40 }}>
        <button
          onClick={() => router.push('/')}
          className="btn-ghost"
          style={{ padding: '10px 18px', fontSize: 14 }}
        >
          ← Back to Research
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontWeight: 900, letterSpacing: '-0.04em', fontSize: 20 }}>
          <div style={{ width: 36, height: 36, borderRadius: 12, background: 'linear-gradient(135deg, var(--hot), var(--cyan))', display: 'grid', placeItems: 'center', fontSize: 16 }}>✦</div>
          Research Oracle — Settings
        </div>
        <div style={{ width: 120 }} />
      </nav>

      <h1 style={{ fontSize: 36, letterSpacing: '-0.06em', marginBottom: 32 }}>Settings & Configuration</h1>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>

        {/* API Keys Status */}
        <motion.div
          className="glass"
          style={{ padding: 28, gridColumn: '1 / -1' }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h2 style={{ margin: '0 0 20px', fontSize: 18 }}>API Key Status</h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Context.dev */}
            <ApiKeyRow
              name="Context.dev API"
              envVar="CONTEXT_DEV_API_KEY"
              configured={contextDevConfigured}
              description="Required for web search, scraping, images, and brand intelligence."
              docsUrl={CONTEXT_DEV_DOCS}
            />

            {/* Gemini */}
            <ApiKeyRow
              name="Google Gemini API"
              envVar="GEMINI_API_KEY"
              configured={geminiConfigured}
              description="Used for query parsing, claim extraction, and answer synthesis."
              docsUrl="https://ai.google.dev/gemini-api"
            />
          </div>

          <div style={{ marginTop: 24, padding: '16px 20px', background: 'rgba(85,231,255,.06)', border: '1px solid rgba(85,231,255,.2)', borderRadius: 16 }}>
            <h3 style={{ margin: '0 0 8px', fontSize: 15, color: 'var(--cyan)' }}>How to configure</h3>
            <p style={{ margin: '0 0 12px', color: 'var(--muted)', fontSize: 13, lineHeight: 1.6 }}>
              Create a <code style={{ fontFamily: 'var(--font-mono)', background: 'rgba(255,255,255,.08)', padding: '2px 6px', borderRadius: 4 }}>.env.local</code> file in your project root:
            </p>
            <pre style={{ background: 'rgba(0,0,0,.3)', padding: '14px 16px', borderRadius: 12, fontFamily: 'var(--font-mono)', fontSize: 13, color: '#b3f4ff', overflow: 'auto', margin: 0 }}>
{`CONTEXT_DEV_API_KEY=ctxt_secret_your_key_here
GEMINI_API_KEY=your_gemini_api_key_here`}
            </pre>
            <p style={{ margin: '12px 0 0', color: 'var(--muted)', fontSize: 12 }}>
              ⚠️ Never commit .env.local to version control. Context.dev API key is only used server-side.
            </p>
          </div>
        </motion.div>

        {/* Research Mode */}
        <motion.div
          className="glass"
          style={{ padding: 28 }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <h2 style={{ margin: '0 0 20px', fontSize: 18 }}>Research Depth</h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {([
              { value: 'fast', icon: '⚡', title: 'Fast', desc: 'Top 3 sources, 2 search queries, no screenshots. Best for quick facts.', credits: '~8–12 credits' },
              { value: 'balanced', icon: '⚖️', title: 'Balanced', desc: 'Top 5 sources, 3 search queries, 1 screenshot. Recommended for most queries.', credits: '~20–35 credits' },
              { value: 'deep', icon: '🔬', title: 'Deep Research', desc: 'Up to 8 sources, 5 queries, full screenshots, image extraction. Best for important research.', credits: '~50–80 credits' },
            ] as const).map((m) => (
              <div
                key={m.value}
                onClick={() => setMode(m.value)}
                style={{ padding: '16px 18px', borderRadius: 16, border: `1px solid ${mode === m.value ? 'rgba(85,231,255,.4)' : 'var(--line)'}`, background: mode === m.value ? 'rgba(85,231,255,.06)' : 'rgba(255,255,255,.03)', cursor: 'pointer', transition: 'all 0.2s' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                  <span style={{ fontSize: 20 }}>{m.icon}</span>
                  <strong style={{ fontSize: 15, color: mode === m.value ? 'var(--cyan)' : 'white' }}>{m.title}</strong>
                  <span style={{ fontSize: 11, color: 'var(--muted)', marginLeft: 'auto', fontFamily: 'var(--font-mono)' }}>{m.credits}</span>
                </div>
                <p style={{ margin: 0, color: 'var(--muted)', fontSize: 13, lineHeight: 1.5 }}>{m.desc}</p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Source Preferences */}
        <motion.div
          className="glass"
          style={{ padding: 28 }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <h2 style={{ margin: '0 0 20px', fontSize: 18 }}>Source Preferences</h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Toggle
              label="Prefer official/primary sources"
              desc="Always prioritize official company pages and SEC filings over analyst estimates."
              value={preferOfficial}
              onChange={setPreferOfficial}
            />
            <Toggle
              label="Exclude blog posts"
              desc="Filter out low-credibility blogs and personal sites from results."
              value={excludeBlogs}
              onChange={setExcludeBlogs}
            />
          </div>

          <div style={{ marginTop: 24, borderTop: '1px solid var(--line)', paddingTop: 20 }}>
            <h3 style={{ margin: '0 0 12px', fontSize: 15 }}>Authority score weights</h3>
            {[
              { label: 'SEC filings / official reports', score: '98%', color: 'var(--green)' },
              { label: 'Government & statistics', score: '90%', color: 'var(--green)' },
              { label: 'Major analyst firms', score: '82%', color: 'var(--cyan)' },
              { label: 'Reputable news outlets', score: '65%', color: 'var(--hot)' },
              { label: 'Blog posts & forums', score: '35%', color: 'var(--muted)' },
            ].map((item) => (
              <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: 13, color: 'var(--muted)' }}>{item.label}</span>
                <span style={{ fontSize: 13, color: item.color, fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{item.score}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Context.dev Endpoint Config */}
        <motion.div
          className="glass"
          style={{ padding: 28, gridColumn: '1 / -1' }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <h2 style={{ margin: '0 0 8px', fontSize: 18 }}>Context.dev Endpoints</h2>
          <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 20 }}>
            All endpoint paths are defined in <code style={{ fontFamily: 'var(--font-mono)' }}>lib/contextDev.ts</code> — easy to update if Context.dev changes their API.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {[
              { name: 'Web Search + Scrape', path: 'POST /web/search', status: 'active' },
              { name: 'Scrape Markdown', path: 'GET /web/scrape/markdown', status: 'active' },
              { name: 'Extract Images', path: 'GET /web/scrape/images', status: 'active' },
              { name: 'Capture Screenshot', path: 'GET /web/scrape/screenshot', status: 'active' },
              { name: 'Brand Intelligence', path: 'GET /brand', status: 'active' },
              { name: 'Crawl Website', path: 'GET /web/crawl/markdown', status: 'available' },
            ].map((ep) => (
              <div key={ep.name} style={{ padding: '12px 16px', background: 'rgba(0,0,0,.2)', borderRadius: 12, border: '1px solid var(--line)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{ep.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--muted)', fontFamily: 'var(--font-mono)', marginTop: 3 }}>{ep.path}</div>
                </div>
                <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: '999px', background: ep.status === 'active' ? 'rgba(98,246,178,.1)' : 'rgba(255,255,255,.06)', color: ep.status === 'active' ? 'var(--green)' : 'var(--muted)', border: `1px solid ${ep.status === 'active' ? 'rgba(98,246,178,.3)' : 'var(--line)'}`, fontWeight: 700, flexShrink: 0 }}>
                  {ep.status}
                </span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </main>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function ApiKeyRow({ name, envVar, configured, description, docsUrl }: {
  name: string;
  envVar: string;
  configured: boolean;
  description: string;
  docsUrl: string;
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, padding: '16px 18px', background: 'rgba(0,0,0,.2)', borderRadius: 14, border: `1px solid ${configured ? 'rgba(98,246,178,.2)' : 'rgba(255,111,145,.2)'}` }}>
      <div style={{ width: 36, height: 36, borderRadius: 10, background: configured ? 'rgba(98,246,178,.12)' : 'rgba(255,111,145,.12)', display: 'grid', placeItems: 'center', fontSize: 18, flexShrink: 0 }}>
        {configured ? '✓' : '⚠'}
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
          <strong style={{ fontSize: 15 }}>{name}</strong>
          <code style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--muted)', background: 'rgba(255,255,255,.06)', padding: '2px 8px', borderRadius: 6 }}>{envVar}</code>
          <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: '999px', background: configured ? 'rgba(98,246,178,.1)' : 'rgba(255,111,145,.1)', color: configured ? 'var(--green)' : 'var(--danger)', border: `1px solid ${configured ? 'rgba(98,246,178,.3)' : 'rgba(255,111,145,.3)'}`, fontWeight: 700 }}>
            {configured ? 'Configured' : 'Not configured'}
          </span>
        </div>
        <p style={{ margin: '0 0 8px', color: 'var(--muted)', fontSize: 13 }}>{description}</p>
        <a href={docsUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, color: 'var(--cyan)', textDecoration: 'none' }}>
          View documentation ↗
        </a>
      </div>
    </div>
  );
}

function Toggle({ label, desc, value, onChange }: {
  label: string;
  desc: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, cursor: 'pointer' }} onClick={() => onChange(!value)}>
      <div style={{ width: 42, height: 24, borderRadius: 12, background: value ? 'var(--cyan)' : 'rgba(255,255,255,.1)', position: 'relative', flexShrink: 0, marginTop: 2, transition: 'background 0.2s' }}>
        <div style={{ width: 18, height: 18, borderRadius: '50%', background: 'white', position: 'absolute', top: 3, left: value ? 21 : 3, transition: 'left 0.2s', boxShadow: '0 1px 4px rgba(0,0,0,.3)' }} />
      </div>
      <div>
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 3 }}>{label}</div>
        <div style={{ fontSize: 12, color: 'var(--muted)' }}>{desc}</div>
      </div>
    </div>
  );
}
