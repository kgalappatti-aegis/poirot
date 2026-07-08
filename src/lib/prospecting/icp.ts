import { IcpSnapshot } from "../types";
import { IcpProfileRow } from "../schema";
import { personaLabel } from "../persona-presets";

export function snapshotFromProfile(row: IcpProfileRow): IcpSnapshot {
  return {
    name: row.name,
    criteria: row.criteria,
    triggerSignals: row.triggerSignals,
    disqualifiers: row.disqualifiers,
    targetPersonas: row.targetPersonas,
  };
}

export function renderIcpForPrompt(snapshot: IcpSnapshot): string {
  const { criteria } = snapshot;
  const lines: string[] = [`ICP: ${snapshot.name}`, "", "Firmographic criteria:"];

  if (criteria.industries.length > 0) lines.push(`- Industries: ${criteria.industries.join(", ")}`);
  const { min, max } = criteria.employeeRange;
  if (min !== undefined || max !== undefined) {
    const range =
      min !== undefined && max !== undefined
        ? `${min}–${max}`
        : min !== undefined
          ? `${min}+`
          : `up to ${max}`;
    lines.push(`- Employee count: ${range}`);
  }
  if (criteria.geographies.length > 0) lines.push(`- Geographies: ${criteria.geographies.join(", ")}`);
  if (criteria.revenueBand) lines.push(`- Revenue band: ${criteria.revenueBand}`);
  if (criteria.techStackHints.length > 0)
    lines.push(`- Tech stack hints: ${criteria.techStackHints.join(", ")}`);

  if (snapshot.triggerSignals.length > 0) {
    lines.push("", "Trigger signals (recent events that make a company a hot prospect):");
    for (const t of snapshot.triggerSignals) lines.push(`- ${t}`);
  }

  if (snapshot.disqualifiers.length > 0) {
    lines.push("", "Disqualifiers (any confirmed hit makes the company a weak prospect):");
    for (const d of snapshot.disqualifiers) lines.push(`- ${d}`);
  }

  lines.push(
    "",
    "Target personas (the buyer roles we sell to):",
    ...snapshot.targetPersonas.map((p) => `- ${personaLabel(p)} (id: ${p})`),
  );

  return lines.join("\n");
}

const LEGAL_SUFFIXES =
  /\b(incorporated|corporation|company|holdings|group|inc|llc|ltd|plc|corp|co|gmbh|ag|sa|nv|ab)\b/g;

export function normalizeCompanyKey(name: string, url?: string): string {
  const hostname = url ? safeHostname(url) : null;
  if (hostname) return hostname.replace(/^www\./, "");
  return name
    .toLowerCase()
    .replace(LEGAL_SUFFIXES, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function safeHostname(url: string): string | null {
  try {
    return new URL(url.includes("://") ? url : `https://${url}`).hostname.toLowerCase();
  } catch {
    return null;
  }
}

export function companyDomain(url?: string): string | null {
  if (!url?.trim()) return null;
  const hostname = safeHostname(url.trim());
  return hostname ? hostname.replace(/^www\./, "") : null;
}

/**
 * Both the URL-derived key and the name-derived key, so "Acme, https://acme.com"
 * and a bare "Acme Inc." still collide.
 */
export function companyKeys(name: string, url?: string): string[] {
  const nameKey = normalizeCompanyKey(name);
  const withUrl = url ? normalizeCompanyKey(name, url) : nameKey;
  return withUrl === nameKey ? [nameKey] : [withUrl, nameKey];
}

export function dedupeCompanies<T extends { name: string; url?: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  const unique: T[] = [];
  for (const item of items) {
    const keys = companyKeys(item.name, item.url || undefined);
    if (keys.some((k) => seen.has(k))) continue;
    for (const k of keys) seen.add(k);
    unique.push(item);
  }
  return unique;
}
