# Research Oracle 🔮

**Evidence-backed AI research agent powered by Context.dev**

Ask any research question in natural language. The agent searches the web, scrapes authoritative sources using Context.dev, extracts structured facts with Gemini, reconciles conflicting claims, and returns a confidence-scored research report with citations and images.

---

## ✨ Features

- 🔍 **Intelligent query parsing** — extracts entity, metric, timeframe, geography
- 🌐 **Authoritative source discovery** — ranks by SEC filings → official → analyst → news → blog
- 🕷️ **Context.dev web scraping** — clean markdown extraction from any URL
- 🧠 **Gemini-powered extraction** — structured claim extraction with confidence scoring
- ⚡ **Conflict detection** — identifies when sources disagree and explains why
- 🖼️ **Image gallery** — product images, screenshots, and brand assets
- 📊 **Confidence ring** — visual confidence meter with multi-factor scoring
- 📤 **Export** — download as Markdown
- 🔒 **Secure** — API keys never exposed to the browser

---

## 🚀 Quick Start

### 1. Clone and install

```bash
git clone <repo>
cd voice
npm install
```

### 2. Configure API keys

Create a `.env.local` file in the project root:

```env
CONTEXT_DEV_API_KEY=ctxt_secret_your_key_here
GEMINI_API_KEY=your_gemini_api_key_here
```

- **Context.dev API key**: Get from [context.dev/dashboard](https://context.dev/dashboard)
- **Gemini API key**: Get from [ai.google.dev](https://ai.google.dev/gemini-api)

> Without API keys, the app runs in **mock mode** with realistic demo data.

### 3. Start development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## 📁 Project Structure

```
voice/
├── app/
│   ├── page.tsx                    # Landing page
│   ├── layout.tsx                  # Root layout
│   ├── globals.css                 # Global styles (glassmorphism + animations)
│   ├── research/[jobId]/page.tsx   # Research results page
│   ├── settings/page.tsx           # Settings page
│   └── api/
│       └── research/
│           ├── route.ts            # POST /api/research (start job)
│           └── [jobId]/route.ts    # GET /api/research/:jobId (get results)
├── lib/
│   ├── contextDev.ts              # Context.dev API wrapper
│   ├── gemini.ts                  # Google Gemini wrapper
│   ├── researchPlanner.ts         # Query parsing & planning
│   ├── sourceDiscovery.ts         # Source search, classify, rank
│   ├── evidenceExtractor.ts       # Claim extraction from markdown
│   ├── confidence.ts              # Confidence scoring
│   ├── synthesizer.ts             # Answer synthesis
│   ├── jobStore.ts                # In-memory job store
│   └── mockData.ts                # Demo data for development
└── types/
    └── research.ts                # All TypeScript types
```

---

## 🔌 Context.dev API Integration

All Context.dev calls are server-side only. Endpoints are defined in [`lib/contextDev.ts`](lib/contextDev.ts):

| Function | Endpoint | Description |
|---------|---------|-------------|
| `webSearch()` | `POST /web/search` | Search + scrape results in one call |
| `scrapeUrl()` | `GET /web/scrape/markdown` | Scrape URL to clean markdown |
| `extractImages()` | `GET /web/scrape/images` | Extract image assets |
| `captureScreenshot()` | `GET /web/scrape/screenshot` | Capture page screenshot |
| `getBrandData()` | `GET /brand` | Get logos, colors, metadata |

---

## 🎯 Research Pipeline

1. **Query Parsed** — Gemini extracts entity, metric, timeframe, geography
2. **Sources Discovered** — Context.dev web search + authority ranking
3. **Content Scraped** — Context.dev markdown scraping
4. **Claims Extracted** — Gemini extracts structured facts with confidence
5. **Images Collected** — Context.dev image extraction + brand logos
6. **Answer Synthesized** — Gemini generates defensible answer with caveats

---

## ⚙️ Research Modes

| Mode | Sources | Queries | Screenshots | Credits |
|------|---------|---------|------------|---------|
| ⚡ Fast | 3 | 2 | No | ~8–12 |
| ⚖️ Balanced | 5 | 3 | 1 | ~20–35 |
| 🔬 Deep | 8 | 5 | All | ~50–80 |

---

## 🎨 Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4 + custom glassmorphism
- **Animations**: Framer Motion
- **LLM**: Google Gemini 2.0 Flash
- **Web Intelligence**: Context.dev REST API

---

## 🔒 Security Notes

- `CONTEXT_DEV_API_KEY` is only used in Next.js API routes — never exposed to the browser
- All scraping happens server-side
- The `.env.local` file is gitignored

---

## 📊 Accuracy Rules

- ❌ Never invent numbers
- ✅ If official data is unavailable, clearly say "estimate"
- ✅ Always show source URLs and evidence snippets
- ✅ Always show timeframe and units
- ✅ Prefer recent, primary sources
- ✅ If sources disagree, show the disagreement
- ✅ Penalize vague or unsourced claims
