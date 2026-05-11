import { Connector } from "./types";
import { CompanyInput, FocusAreaId, RawSignal } from "../types";

const API = "https://api.github.com";

interface SearchOrgResult {
  items?: Array<{ login: string; type: string }>;
}

interface OrgDetails {
  login: string;
  name?: string;
  description?: string;
  public_repos?: number;
  followers?: number;
  blog?: string;
  html_url?: string;
}

interface Repo {
  name: string;
  full_name: string;
  description?: string | null;
  stargazers_count?: number;
  forks_count?: number;
  open_issues_count?: number;
  language?: string | null;
  archived?: boolean;
  fork?: boolean;
  pushed_at?: string;
  html_url?: string;
}

interface Advisory {
  ghsa_id?: string;
  summary?: string;
  severity?: string;
  cve_id?: string | null;
  html_url?: string;
  published_at?: string;
}

function headers(): HeadersInit {
  const h: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "Poirot demo-prep research",
  };
  if (process.env.GITHUB_TOKEN) h.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return h;
}

async function jsonOrNull<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { headers: headers() });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function candidateOrgLogins(company: CompanyInput): string[] {
  const out = new Set<string>();
  const base = company.name.toLowerCase().trim();
  out.add(base.replace(/\s+/g, ""));
  out.add(base.replace(/\s+/g, "-"));
  try {
    const host = new URL(company.url.startsWith("http") ? company.url : `https://${company.url}`)
      .hostname.replace(/^www\./, "");
    const apex = host.split(".")[0];
    if (apex) out.add(apex);
  } catch {}
  return [...out].filter((s) => /^[a-z0-9][a-z0-9-]*$/i.test(s));
}

async function findOrg(company: CompanyInput): Promise<OrgDetails | null> {
  for (const slug of candidateOrgLogins(company)) {
    const direct = await jsonOrNull<OrgDetails & { message?: string }>(
      `${API}/orgs/${encodeURIComponent(slug)}`,
    );
    if (direct && direct.login) return direct;
  }
  const search = await jsonOrNull<SearchOrgResult>(
    `${API}/search/users?q=${encodeURIComponent(company.name)}+type:org&per_page=3`,
  );
  const first = search?.items?.find((i) => i.type === "Organization");
  if (!first) return null;
  return jsonOrNull<OrgDetails>(`${API}/orgs/${encodeURIComponent(first.login)}`);
}

function daysSince(iso?: string): number | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (isNaN(t)) return null;
  return Math.floor((Date.now() - t) / (1000 * 60 * 60 * 24));
}

export const githubConnector: Connector = {
  id: "github",
  label: "GitHub",
  description:
    "Public GitHub org activity: top repos, language mix, recent commit recency, published security advisories",
  authMode: "none",
  requiredEnvVars: [],
  servesFocusAreas: ["devops-eng", "cloud-infra", "soc-cyber"],
  isConfigured: () => true,
  async fetch(company, focusAreaIds): Promise<RawSignal[]> {
    const interested = new Set(focusAreaIds);
    const signals: RawSignal[] = [];

    const org = await findOrg(company);
    if (!org) return [];

    const orgUrl = org.html_url ?? `https://github.com/${org.login}`;

    const repos =
      (await jsonOrNull<Repo[]>(
        `${API}/orgs/${encodeURIComponent(org.login)}/repos?per_page=100&sort=updated&type=public`,
      )) ?? [];

    const active = repos.filter((r) => !r.fork && !r.archived);
    const topByStars = [...active]
      .sort((a, b) => (b.stargazers_count ?? 0) - (a.stargazers_count ?? 0))
      .slice(0, 5);

    if (interested.has("devops-eng") || interested.has("cloud-infra")) {
      const langCounts = active.reduce<Record<string, number>>((acc, r) => {
        if (r.language) acc[r.language] = (acc[r.language] ?? 0) + 1;
        return acc;
      }, {});
      const langMix = Object.entries(langCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([l, n]) => `${l} (${n})`)
        .join(", ");

      const mostRecent = active
        .map((r) => ({ r, age: daysSince(r.pushed_at) }))
        .filter((x) => x.age !== null)
        .sort((a, b) => (a.age! - b.age!))[0];

      signals.push({
        connectorId: "github",
        focusAreaId: "devops-eng",
        title: `Public GitHub footprint: ${active.length} active repos${org.public_repos ? ` of ${org.public_repos} total` : ""}`,
        summary: `${org.name ?? org.login} maintains ${active.length} non-fork, non-archived public repos on GitHub.${langMix ? ` Top languages: ${langMix}.` : ""}${mostRecent ? ` Most recent push: ${mostRecent.age}d ago to ${mostRecent.r.name}.` : ""}`,
        source: orgUrl,
      });

      if (mostRecent && mostRecent.age !== null && mostRecent.age > 180) {
        signals.push({
          connectorId: "github",
          focusAreaId: "devops-eng",
          title: `GitHub activity dormant: no public push in ${mostRecent.age} days`,
          summary: `The most recently updated public repo (${mostRecent.r.name}) was last pushed ${mostRecent.age} days ago. Either open-source effort has gone quiet or engineering has moved to private repos.`,
          source: orgUrl,
        });
      }
    }

    if (interested.has("devops-eng")) {
      for (const r of topByStars) {
        if ((r.stargazers_count ?? 0) < 50) continue;
        const age = daysSince(r.pushed_at);
        const ageNote =
          age === null
            ? ""
            : age > 365
              ? ` Not pushed in ${age} days (stale).`
              : ` Last push ${age}d ago.`;
        signals.push({
          connectorId: "github",
          focusAreaId: "devops-eng",
          title: `Top public repo: ${r.name} (${r.stargazers_count}★)`,
          summary: `${r.full_name}${r.language ? ` — ${r.language}` : ""}. ${r.description ?? "(no description)"} ${r.stargazers_count}★, ${r.forks_count ?? 0} forks, ${r.open_issues_count ?? 0} open issues.${ageNote}`,
          source: r.html_url ?? `https://github.com/${r.full_name}`,
        });
      }
    }

    if (interested.has("soc-cyber")) {
      const advisories =
        (await jsonOrNull<Advisory[]>(
          `${API}/orgs/${encodeURIComponent(org.login)}/security-advisories?per_page=20&state=published`,
        )) ?? [];
      const recent = advisories
        .filter((a) => a.summary)
        .sort((a, b) => (b.published_at ?? "").localeCompare(a.published_at ?? ""))
        .slice(0, 5);

      for (const a of recent) {
        const sev = (a.severity ?? "unknown").toLowerCase();
        signals.push({
          connectorId: "github",
          focusAreaId: "soc-cyber",
          title: `GitHub security advisory (${sev}): ${a.summary}`,
          summary: `${org.name ?? org.login} published security advisory ${a.ghsa_id ?? ""}${a.cve_id ? ` (${a.cve_id})` : ""} at severity ${sev}.${a.published_at ? ` Published ${a.published_at.slice(0, 10)}.` : ""}`,
          source: a.html_url ?? orgUrl,
          date: a.published_at,
        });
      }
    }

    return signals;
  },
};
