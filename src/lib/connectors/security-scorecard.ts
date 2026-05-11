import { Connector } from "./types";
import { RawSignal } from "../types";

const API_BASE = "https://api.securityscorecard.io";

interface CompanyResponse {
  domain?: string;
  name?: string;
  score?: number;
  grade?: string;
  grade_url?: string;
  industry?: string;
  size?: string;
  last30day_score_change?: number;
  last_30day_score_change?: number;
}

interface FactorEntry {
  name?: string;
  grade?: string;
  score?: number;
  issue_summary?: Array<{ type?: string; count?: number; severity?: string }>;
}

interface FactorsResponse {
  entries?: FactorEntry[];
}

interface IssueEntry {
  type?: string;
  severity?: string;
  count?: number;
  first_seen?: string;
  last_seen?: string;
  issue_type_title?: string;
}

interface IssuesResponse {
  entries?: IssueEntry[];
}

function normSeverity(s?: string): "high" | "medium" | "low" | null {
  if (!s) return null;
  const v = s.toLowerCase();
  if (v === "critical" || v === "high") return "high";
  if (v === "medium") return "medium";
  if (v === "low" || v === "info" || v === "informational") return "low";
  return null;
}

export const securityScorecardConnector: Connector = {
  id: "security-scorecard",
  label: "SecurityScorecard",
  description: "Cyber risk rating: overall grade, factor breakdowns, and active issues by severity",
  authMode: "api-key",
  requiredEnvVars: ["SECURITYSCORECARD_API_KEY"],
  servesFocusAreas: ["soc-cyber", "it-cio", "data-protection"],
  isConfigured: () => !!process.env.SECURITYSCORECARD_API_KEY,
  async fetch(company): Promise<RawSignal[]> {
    const key = process.env.SECURITYSCORECARD_API_KEY;
    if (!key) return [];

    let domain: string;
    try {
      domain = new URL(
        company.url.startsWith("http") ? company.url : `https://${company.url}`,
      ).hostname.replace(/^www\./, "");
    } catch {
      return [];
    }

    const headers = { Authorization: `Token ${key}`, Accept: "application/json" };
    const platformUrl = `https://platform.securityscorecard.io/#/scorecard/${domain}/factors`;
    const signals: RawSignal[] = [];

    try {
      const res = await fetch(`${API_BASE}/companies/${encodeURIComponent(domain)}`, { headers });
      if (res.ok) {
        const data = (await res.json()) as CompanyResponse;
        if (typeof data.score === "number" || data.grade) {
          const change = data.last30day_score_change ?? data.last_30day_score_change;
          const changeStr =
            typeof change === "number"
              ? ` 30-day change: ${change > 0 ? "+" : ""}${change}.`
              : "";
          signals.push({
            connectorId: "security-scorecard",
            focusAreaId: "soc-cyber",
            title: `Overall SecurityScorecard rating: ${data.grade ?? "?"}${typeof data.score === "number" ? ` (${data.score}/100)` : ""}`,
            summary: `${data.name ?? domain} carries an overall SecurityScorecard grade of ${data.grade ?? "?"}${typeof data.score === "number" ? ` (${data.score}/100)` : ""}.${changeStr} Industry: ${data.industry ?? "n/a"}.`,
            source: platformUrl,
          });
        }
      }
    } catch {}

    try {
      const res = await fetch(
        `${API_BASE}/companies/${encodeURIComponent(domain)}/factors`,
        { headers },
      );
      if (res.ok) {
        const data = (await res.json()) as FactorsResponse;
        for (const f of data.entries ?? []) {
          if (!f.name || !f.grade) continue;
          const subA = f.grade !== "A";
          const issueLine = (f.issue_summary ?? [])
            .filter((i) => i.severity && ["HIGH", "CRITICAL"].includes(i.severity.toUpperCase()))
            .map((i) => `${i.count ?? "?"} ${i.severity}`)
            .join(", ");
          signals.push({
            connectorId: "security-scorecard",
            focusAreaId: f.name.toLowerCase().includes("patching") || f.name.toLowerCase().includes("endpoint") ? "it-cio" : "soc-cyber",
            title: `Factor "${f.name}": ${f.grade}${typeof f.score === "number" ? ` (${f.score}/100)` : ""}${subA ? " — below A" : ""}`,
            summary: `SecurityScorecard rates ${domain}'s ${f.name} factor as ${f.grade}${typeof f.score === "number" ? ` (${f.score}/100)` : ""}.${issueLine ? ` Top severity issues: ${issueLine}.` : ""}`,
            source: platformUrl,
          });
        }
      }
    } catch {}

    try {
      const res = await fetch(
        `${API_BASE}/companies/${encodeURIComponent(domain)}/issues?status=active&limit=30`,
        { headers },
      );
      if (res.ok) {
        const data = (await res.json()) as IssuesResponse;
        const ranked = (data.entries ?? [])
          .map((i) => ({ i, sev: normSeverity(i.severity) }))
          .filter((x) => x.sev === "high" || x.sev === "medium")
          .sort((a, b) => (a.sev === "high" ? -1 : 1));
        for (const { i } of ranked.slice(0, 10)) {
          const typeName = i.issue_type_title ?? i.type ?? "unknown";
          signals.push({
            connectorId: "security-scorecard",
            focusAreaId: "soc-cyber",
            title: `Active ${i.severity?.toUpperCase() ?? "?"} issue: ${typeName}${i.count ? ` (${i.count} occurrences)` : ""}`,
            summary: `${i.count ?? "Multiple"} active ${i.severity ?? ""} occurrences of "${typeName}" observed on ${domain}.${i.first_seen ? ` First seen ${i.first_seen}.` : ""}${i.last_seen ? ` Last seen ${i.last_seen}.` : ""}`,
            source: platformUrl,
            date: i.first_seen ?? i.last_seen,
          });
        }
      }
    } catch {}

    return signals;
  },
};
