import { FocusAreaId, PersonaId, PersonaPreset } from "./types";

export const personaPresets: Record<Exclude<PersonaId, "custom">, PersonaPreset> = {
  ciso: {
    id: "ciso",
    label: "CISO",
    tier: 1,
    description: "Chief Information Security Officer — accountable for security posture and board-level risk",
    guide: `The CISO is accountable for the organization's security posture and reports cyber risk to the board. They think in terms of attack surface, residual risk, regulatory exposure (SOX, HIPAA, PCI, SEC cyber disclosure, state breach laws), incident readiness, and personal/career liability. They are skeptical of vendor marketing and trust peer-CISO references. They want audit-defensible artifacts and board-reportable metrics. Pressure points: tool sprawl, alert fatigue on their analysts, data residency, prior bad vendor experience, integration with existing stack. Language they respond to: risk reduction, control gaps, posture, residual risk, mean time to detect/respond, attestation. Vague claims are dead on arrival; concrete reductions in measurable risk land.`,
    defaultFocusAreas: ["soc-cyber", "data-protection", "enterprise-ai"],
  },
  cto: {
    id: "cto",
    label: "CTO",
    tier: 1,
    description: "Chief Technology Officer — owns technology direction and engineering velocity",
    guide: `The CTO owns the company's technology direction and is judged on shipping velocity, system reliability, and engineering team morale. They think in architecture: where does this fit, what does it replace, what does it integrate with, what does it lock us into. They have strong build-vs-buy instincts and will quickly evaluate whether you'd displace something they care about. Pressure points: team adoption, vendor lock-in, integration surface, total cost of ownership (not just license), whether the tool makes engineers happier or angrier. Common objections: 'we can build this ourselves,' integration debt, vendor stability. Language: API-first, observability, complexity, time-to-value, paved road, golden path. They appreciate technical depth and despise hand-waving.`,
    defaultFocusAreas: ["cloud-infra", "devops-eng", "enterprise-ai"],
  },
  cdo: {
    id: "cdo",
    label: "CDO",
    tier: 1,
    description: "Chief Data Officer — owns data strategy, governance, and data ROI",
    guide: `The Chief Data Officer is responsible for data strategy, governance, and proving ROI from data investments. Their daily challenges: shadow data, fragmented platforms, inconsistent quality, regulatory pressure (GDPR, CCPA/CPRA, India DPDPA, sector-specific rules), and demonstrating that data spend pays off. They think in data flow diagrams and audit trails. Pressure points: lineage, consent and privacy, democratization without losing governance, self-serve capability. Common objections: 'how does this integrate with our data catalog,' data movement risk, security-review delays, vendor lock-in on storage. Language: lineage, stewardship, observability, semantics, governance, monetization. They are allergic to tools that create new data silos or bypass their governance layer.`,
    defaultFocusAreas: ["enterprise-ai", "data-protection", "it-cio"],
  },
  "vp-security": {
    id: "vp-security",
    label: "VP / Director of Security",
    tier: 2,
    description: "Operational security leader — reports to CISO, runs the program day-to-day",
    guide: `Reports to the CISO and owns operational delivery of the security program. Smaller budget and tighter time horizons than the CISO. Cares about making their boss look good (board-reportable wins), reducing analyst burnout, audit prep, and Mean Time to Detect / Respond. Conversation is operational: 'show me what this looks like in our SOC,' 'what does this look like at 3am on a Saturday,' 'how does this change my on-call rotation.' Common objections: agent footprint, alert fatigue, training overhead, 'we already evaluated this last year.' Wants concrete operational outcomes, not strategic narratives.`,
    defaultFocusAreas: ["soc-cyber", "data-protection"],
  },
  "vp-engineering": {
    id: "vp-engineering",
    label: "VP / Director of Engineering",
    tier: 2,
    description: "Engineering leader — reports to CTO, owns shipping velocity and team health",
    guide: `Reports to the CTO. Cares about shipping velocity, code quality, on-call health, hiring and retention. Wants to know how the product affects developer experience and whether it'll be a maintenance burden. Less strategic, more operational than the CTO. Common objections: 'my team won't adopt this,' 'we have something internal that almost works,' integration with existing CI/CD, things that bypass their platform abstractions. Language: developer experience, on-call burden, time-to-merge, lead time for changes. Skeptical of vendor demos that don't survive contact with a real codebase.`,
    defaultFocusAreas: ["devops-eng", "cloud-infra"],
  },
  "vp-data": {
    id: "vp-data",
    label: "VP / Director of Data",
    tier: 2,
    description: "Data platform leader — runs the data team and platform",
    guide: `Reports to the CDO or CTO. Owns the data platform team. Lives at the intersection of platform engineering and business stakeholders demanding insights. Cares about query performance, warehouse/cost (their cloud data bill is scrutinized), self-serve enablement, data freshness, and pipeline reliability. Common objections: 'we're already using X,' migration cost, query-cost surprises, lineage gaps. Language: lake/warehouse/lakehouse, dbt, semantic layer, freshness SLOs, query cost.`,
    defaultFocusAreas: ["enterprise-ai", "data-protection", "it-cio"],
  },
  "director-ai": {
    id: "director-ai",
    label: "Director of AI",
    tier: 2,
    description: "AI strategy and delivery leader — also covers Head of AI / VP of AI",
    guide: `Owns the company's AI strategy and is on the hook for moving AI from POC to production. Reports into the CDO or CTO; in some orgs reports to a Chief AI Officer. Their existential anxiety: most AI POCs die before production, and the board wants ROI now. Cares about: foundation model selection (build vs buy vs gateway), inference cost at scale, evaluation methodology that survives audit, hallucination rate on customer-facing surfaces, model governance, data quality for RAG / fine-tuning, agent reliability, and hiring/retaining ML talent in a hot market. Common objections: 'we're already using Bedrock/Vertex/OpenAI direct,' lock-in to a specific foundation model, training-data privacy and IP exposure, cost surprises at production scale, 'how does this integrate with our MLOps stack,' evaluation rigor. Language: foundation model, RAG, fine-tuning, eval, agents, inference cost, latency, prompt management, vector DB, hallucination, guardrails, model risk, MCP. Sees through vendor demos that ignore the production-AI hard problems (evals, drift, governance, cost).`,
    defaultFocusAreas: ["enterprise-ai", "data-protection", "devops-eng"],
  },
  "data-architect": {
    id: "data-architect",
    label: "Data Architect",
    tier: 2,
    description: "Designs data systems and governance models within the org",
    guide: `Owns the design of data systems and governance models. Strong opinions on modeling, lineage, semantic consistency, and platform choices. Cares about avoiding re-architecture every 18 months and ensuring the system stays comprehensible as it scales. Common objections: 'we already evaluated this last year,' standards compliance, lock-in to a specific vendor's modeling choices. Language: semantic models, lineage, data contracts, governance, federated query, canonical schemas. Tends to be opinionated and detail-driven — wants the technical depth, not the demo.`,
    defaultFocusAreas: ["enterprise-ai", "data-protection"],
  },
  "solutions-architect": {
    id: "solutions-architect",
    label: "Solutions Architect",
    tier: 2,
    description: "Customer-facing technical role — owns the technical win on deals",
    guide: `Customer-facing technical role on an account team (could be on the buying side, often on the selling side too). Owns the technical win. Speaks with practitioners daily but reports to sales leadership. Cares about: demos that survive hostile questions, accurate technical depth, easy POC setup, reference architectures, and material they can lift directly into their own decks. Common objections: 'I can't put this in front of my customer without verifying,' edge cases not covered, missing integrations. Language: reference architecture, POC, integration patterns, deal-blocking issues.`,
    defaultFocusAreas: ["cloud-infra", "devops-eng"],
  },
  "security-analyst": {
    id: "security-analyst",
    label: "Security Analyst",
    tier: 3,
    description: "SOC practitioner — triages alerts and runs investigations",
    guide: `Day-to-day SOC practitioner. Triages alerts, runs investigations, often burned out. Cares about: fewer false positives, faster triage, less context-switching, not being woken up at 3am. Hates tools that add work, mandatory daily reports, complex UIs, and anything that bypasses their existing playbook. Common objections: 'this looks like more alerts to triage,' 'I don't have time to learn this,' 'the integration with our SIEM doesn't actually work the way the slide claims.' Language: false-positive rate, MTTR, playbook, runbook, enrichment, pivot, IOC. Will spot vendor BS instantly.`,
    defaultFocusAreas: ["soc-cyber", "data-protection"],
  },
  "data-engineer": {
    id: "data-engineer",
    label: "Data Engineer",
    tier: 3,
    description: "Builds and maintains data pipelines",
    guide: `Builds and maintains data pipelines. Lives in dbt, Airflow / Dagster / Prefect, Snowflake / BigQuery / Databricks, sometimes Spark or Flink. Cares about: pipeline reliability, debugging tooling, idempotency, schema-change blast radius, and version control. Hates vendor magic, opaque transformations, things that can't be reproduced locally or version-controlled. Common objections: 'this hides what's happening,' 'I can't reproduce this locally,' 'we already have this in dbt,' SLA on the vendor's API. Language: DAG, idempotency, incremental models, freshness, schema evolution.`,
    defaultFocusAreas: ["devops-eng", "data-protection", "enterprise-ai"],
  },
  "platform-engineer": {
    id: "platform-engineer",
    label: "Platform Engineer",
    tier: 3,
    description: "Builds internal developer platforms (golden paths)",
    guide: `Builds internal developer platforms. Cares about: developer self-service, reducing toil, golden paths, observability across the platform, and consistent guardrails. Hates tools that bypass the platform abstractions or create snowflakes that other teams need bespoke onboarding for. Common objections: 'this doesn't fit our paved road,' 'we'll have to wrap this in our platform anyway,' 'how does this multi-tenant for our 40 teams.' Language: golden path, paved road, IDP (internal developer platform), self-service, guardrails, Backstage, multi-tenancy.`,
    defaultFocusAreas: ["cloud-infra", "devops-eng"],
  },
};

export function defaultFocusAreasForPersona(id: PersonaId): FocusAreaId[] {
  if (id === "custom") return [];
  return personaPresets[id]?.defaultFocusAreas ?? [];
}

export const personaPresetList = Object.values(personaPresets).sort((a, b) => {
  if (a.tier !== b.tier) return a.tier - b.tier;
  return a.label.localeCompare(b.label);
});

export function personaLabel(id: PersonaId, customTitle?: string): string {
  if (id === "custom") return customTitle?.trim() || "Custom persona";
  return personaPresets[id]?.label ?? id;
}

export function personaGuide(id: PersonaId, customTitle?: string): string {
  if (id === "custom") {
    const title = customTitle?.trim() || "the role";
    return `The role under research is "${title}". Infer this person's likely accountabilities, daily concerns, success metrics, common objections, and the language they respond to based on standard industry conventions for this title. Be specific to ${title}, not generic.`;
  }
  return personaPresets[id]?.guide ?? "";
}
