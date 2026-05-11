import { FocusAreaId, FocusPreset } from "./types";

export const focusPresets: Record<Exclude<FocusAreaId, "custom">, FocusPreset> = {
  "soc-cyber": {
    id: "soc-cyber",
    label: "Cybersecurity / SOC",
    description: "Breach exposure, security posture, SOC maturity",
    signals: [
      "Recent breaches or security incidents",
      "Disclosed CVEs affecting their products",
      "Regulatory fines (GDPR, HIPAA, CCPA)",
      "Incident history in 8-K filings or press",
      "Open security/SOC job postings as gap indicators",
      "Public ransomware victim listings",
    ],
  },
  "cloud-infra": {
    id: "cloud-infra",
    label: "Cloud / Infrastructure",
    description: "Cloud migration, outage history, multi-cloud sprawl",
    signals: [
      "Cloud migration announcements or status",
      "Public outage / status-page history",
      "Multi-cloud or hybrid complexity signals",
      "Cloud cost commentary in earnings calls",
      "Infrastructure leadership hires or churn",
    ],
  },
  "hr-people": {
    id: "hr-people",
    label: "HR / People ops",
    description: "Workforce health and culture signals",
    signals: [
      "Layoff announcements",
      "Glassdoor rating trend and recent themes",
      "Executive / leadership churn",
      "Hiring freezes or rescinded offers",
      "Return-to-office friction",
    ],
  },
  "finance-cfo": {
    id: "finance-cfo",
    label: "Finance / CFO",
    description: "Financial pressure and cost signals",
    signals: [
      "Earnings misses or guidance cuts",
      "Cost-cutting announcements",
      "CFO turnover",
      "Audit findings or going-concern notes",
      "Debt covenants or refinancing news",
    ],
  },
  "devops-eng": {
    id: "devops-eng",
    label: "DevOps / Engineering",
    description: "Engineering velocity and tech debt",
    signals: [
      "Public tech debt commentary",
      "CI/CD fragmentation signals",
      "Incident postmortems",
      "Platform engineering initiative mentions",
      "Engineering blog / GitHub activity health",
    ],
  },
  "customer-experience": {
    id: "customer-experience",
    label: "Customer experience",
    description: "Customer satisfaction trajectory",
    signals: [
      "G2 / Trustpilot review trends",
      "Public churn or retention commentary",
      "SLA breach history",
      "Customer-facing incidents",
      "NPS or CSAT references in earnings",
    ],
  },
  "it-cio": {
    id: "it-cio",
    label: "IT / CIO office",
    description: "Modernization and vendor landscape",
    signals: [
      "Legacy modernization projects",
      "Vendor sprawl / consolidation themes",
      "Digital transformation program mentions",
      "ERP / core system upgrade plans",
      "CIO or CDO leadership signals",
    ],
  },
};

export const focusPresetList = Object.values(focusPresets);

export function focusLabel(id: FocusAreaId): string {
  if (id === "custom") return "Custom";
  return focusPresets[id]?.label ?? id;
}
