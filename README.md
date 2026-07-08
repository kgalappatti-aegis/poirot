# Poirot

Demo-prep research aggregator. Give it a company name + URL and a set of focus areas; get back a structured, severity-rated brief you can read at a customer demo or export to PDF.

Built around a pluggable connector framework — web search, SEC EDGAR, SecurityScorecard, Shodan, peer comparison — fanned out in parallel and synthesized into one document by Claude.

## Quick start

```bash
git clone https://github.com/kgalappatti-aegis/poirot.git
cd poirot
npm install
cp .env.example .env        # fill in keys (see below)
docker compose up -d        # local Postgres on :5433
npm run db:push             # create schema
npm run dev                 # http://localhost:3000
```

Log in with `APP_PASSWORD`. Enter a company, pick focus areas, hit Generate.

## What it produces

Each brief has a fixed structure:

1. **Snapshot** — one-line description, industry, size, headquarters, peers compared, notable facts.
2. **Findings** — grouped by focus area, severity-rated (high / medium / low), with linked sources.
3. **Sector patterns** — what peers in the same sector are doing, gap-rated (`behind` / `parity` / `ahead`) against the target.
4. **Demo talking points** — 3–5 lines, ready to say out loud, drawn from the strongest findings and sector gaps.

Each brief is saved in Postgres and can be downloaded as PDF.

## Focus areas

Chips on the form. Stackable. Each preset has signals baked into the prompt:

| Chip | Signals |
| --- | --- |
| Cybersecurity / SOC | Breaches, CVEs, regulatory fines, incident history, security hiring gaps |
| Cloud / Infrastructure | Migration status, outage history, multi-cloud sprawl, cost signals |
| HR / People ops | Layoffs, Glassdoor trends, leadership churn, hiring freezes |
| Finance / CFO | Earnings misses, cost cutting, CFO turnover, audit findings |
| DevOps / Engineering | Tech-debt signals, CI/CD fragmentation, incident postmortems |
| Customer experience | Review trends, churn, SLA breach history |
| IT / CIO office | Legacy modernization, vendor sprawl, digital transformation |
| Custom | Free-form signals you type into the form |

## Connectors

Each connector is independent — fan-out is parallel, errors are isolated. A connector only fires if it's *configured* (env vars present) and *serves* at least one selected focus area.

| Connector | Env var | What it adds | Notes |
| --- | --- | --- | --- |
| `web-search` | `ANTHROPIC_API_KEY` | General web research via Claude's `web_search` tool | Always-on baseline |
| `sector-peers` | `ANTHROPIC_API_KEY` | Peer-pattern research; gap analysis vs. target | Auto-suggests peers if none supplied |
| `edgar` | _(none)_ | SEC EDGAR full-text search, CIK-resolved, focus-area-specific queries (Item 1.05, 5.02, 2.05, risk-factor language) | Public — no key needed |
| `security-scorecard` | `SECURITYSCORECARD_API_KEY` | Overall grade, 10 factor scores, active high-severity issues | Paid API |
| `shodan` | `SHODAN_API_KEY` | Subdomains, exposed ports, CVEs, top CPEs/tags | Falls back to free InternetDB when the paid search endpoint is unavailable |
| `crunchbase` | `CRUNCHBASE_API_KEY` | Funding rounds, headcount band, founding date | Paid API |
| `hibp` | `HIBP_API_KEY` | Breaches affecting the company's domain | $3.95/mo |

The `/connectors` page shows live status of each — which are configured, what env vars they need, and which focus areas they serve.

## How a brief is generated

```
            ┌──────────────────────────────────────┐
input  →    │ Resolve peers (user-supplied or      │
            │ auto-suggested by Claude Haiku)      │
            └─────────────┬────────────────────────┘
                          ↓
            ┌──────────────────────────────────────┐
            │ Orchestrator — fan out to connectors │
            │ relevant to selected focus areas     │
            └─────────────┬────────────────────────┘
                          ↓
            ┌──────────────────────────────────────┐
            │ Raw signals (per-connector, tagged   │
            │ kind=target or kind=peer-pattern)    │
            └─────────────┬────────────────────────┘
                          ↓
            ┌──────────────────────────────────────┐
            │ Synthesize via Claude Sonnet 4.6 →   │
            │ snapshot / findings / sector         │
            │ insights / talking points            │
            └─────────────┬────────────────────────┘
                          ↓
            ┌──────────────────────────────────────┐
output →    │ Persist to Postgres, render in UI    │
            │ or as PDF                            │
            └──────────────────────────────────────┘
```

Typical run takes 2–4 minutes depending on how many connectors fire and how aggressive the web-search tool gets.

## Project layout

```
src/
├── app/
│   ├── page.tsx                    # new-brief form + recent briefs
│   ├── brief/[id]/page.tsx         # saved brief view
│   ├── connectors/page.tsx         # connector status dashboard
│   ├── login/                      # password gate
│   └── api/brief/
│       ├── route.ts                # POST: generate
│       └── [id]/pdf/route.ts       # GET: download PDF
├── lib/
│   ├── types.ts                    # shared types
│   ├── focus-presets.ts            # the 7 + custom
│   ├── orchestrator.ts             # connector fan-out
│   ├── synthesize.ts               # final Claude synthesis call
│   ├── peers.ts                    # peer auto-suggest
│   ├── brief-pdf.tsx               # @react-pdf/renderer Document
│   ├── db.ts, schema.ts            # Drizzle + pg
│   └── connectors/                 # one file per connector
└── components/                     # React UI components
```

## Tech stack

- **Next.js 15** (App Router, server components, route handlers)
- **TypeScript** strict
- **Tailwind v4**
- **Drizzle ORM** + `pg` (Postgres)
- **Anthropic SDK** — Claude Sonnet 4.6 for synthesis and per-connector research, Claude Haiku 4.5 for peer suggestion
- **@react-pdf/renderer** for PDF export
- **Docker Compose** for local Postgres

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | Postgres connection string |
| `ANTHROPIC_API_KEY` | yes | Claude (web search, peer suggest, synthesis) |
| `APP_PASSWORD` | yes | Password for the login page |
| `SESSION_SECRET` | yes | Cookie value verified by middleware |
| `SECURITYSCORECARD_API_KEY` | no | Enables SecurityScorecard connector |
| `SHODAN_API_KEY` | no | Enables Shodan connector (works on free OSS plan) |
| `CRUNCHBASE_API_KEY` | no | Enables Crunchbase connector |
| `HIBP_API_KEY` | no | Enables HIBP breach search |

## Deployment

Designed for Vercel. After pushing:

1. Import the repo into Vercel
2. Set all required env vars in the project settings
3. Point `DATABASE_URL` at a hosted Postgres (Neon, Vercel Postgres, Supabase — anything that speaks the standard wire protocol)
4. Run `npm run db:push` against the production database once

The brief generation route is wrapped in `maxDuration = 300` to allow long synthesis runs.

## Adding a connector

1. Create `src/lib/connectors/your-connector.ts` exporting a `Connector` that conforms to `src/lib/connectors/types.ts`.
2. Register it in `src/lib/connectors/index.ts`.
3. Add any required env vars to `.env.example`.

A connector declares:
- `id`, `label`, `description`
- `authMode`, `requiredEnvVars`, `isConfigured()`
- `servesFocusAreas` — which focus areas this connector contributes to
- `fetch(company, focusAreaIds, ctx)` → `RawSignal[]`

The orchestrator handles selection and parallelization; synthesis handles dedup, severity rating, and demo talking points.
