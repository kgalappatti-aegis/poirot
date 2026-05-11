import { Connector } from "./types";
import { RawSignal } from "../types";

const API_BASE = "https://api.shodan.io";
const INTERNETDB_BASE = "https://internetdb.shodan.io";
const MAX_IPS = 60;

interface DomainResponse {
  domain?: string;
  tags?: string[];
  data?: Array<{
    subdomain?: string;
    type?: string;
    value?: string;
    last_seen?: string;
    ports?: number[];
  }>;
}

interface InternetDbHost {
  ip?: string;
  ports?: number[];
  cpes?: string[];
  vulns?: string[];
  hostnames?: string[];
  tags?: string[];
}

const RISKY_PORTS: Record<number, string> = {
  22: "SSH",
  23: "Telnet",
  445: "SMB",
  1433: "MSSQL",
  1521: "Oracle",
  2375: "Docker API (unauth)",
  3306: "MySQL",
  3389: "RDP",
  5432: "PostgreSQL",
  5900: "VNC",
  5985: "WinRM HTTP",
  5986: "WinRM HTTPS",
  6379: "Redis",
  9200: "Elasticsearch",
  9300: "Elasticsearch transport",
  11211: "memcached",
  27017: "MongoDB",
};

function rank<T>(map: Map<T, number>): Array<{ value: T; count: number }> {
  return [...map.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count);
}

async function lookupInternetDb(ip: string): Promise<InternetDbHost | null> {
  try {
    const res = await fetch(`${INTERNETDB_BASE}/${ip}`);
    if (!res.ok) return null;
    return (await res.json()) as InternetDbHost;
  } catch {
    return null;
  }
}

export const shodanConnector: Connector = {
  id: "shodan",
  label: "Shodan",
  description: "Internet-exposed assets, subdomains, open ports, and CVEs visible to Shodan for the company's domain",
  authMode: "api-key",
  requiredEnvVars: ["SHODAN_API_KEY"],
  servesFocusAreas: ["soc-cyber", "it-cio", "data-protection"],
  isConfigured: () => !!process.env.SHODAN_API_KEY,
  async fetch(company): Promise<RawSignal[]> {
    const key = process.env.SHODAN_API_KEY;
    if (!key) return [];

    let domain: string;
    try {
      domain = new URL(
        company.url.startsWith("http") ? company.url : `https://${company.url}`,
      ).hostname.replace(/^www\./, "");
    } catch {
      return [];
    }

    const signals: RawSignal[] = [];
    const domainPage = `https://www.shodan.io/domain/${domain}`;
    const ips = new Set<string>();
    let subdomainCount = 0;
    let domainTags: string[] = [];
    const subdomainSamples: string[] = [];

    try {
      const res = await fetch(
        `${API_BASE}/dns/domain/${encodeURIComponent(domain)}?key=${encodeURIComponent(key)}`,
      );
      if (res.ok) {
        const data = (await res.json()) as DomainResponse;
        domainTags = data.tags ?? [];
        const subdomains = new Set<string>();
        for (const r of data.data ?? []) {
          if (r.subdomain) subdomains.add(r.subdomain);
          if (r.type === "A" && r.value && /^\d+\.\d+\.\d+\.\d+$/.test(r.value)) {
            ips.add(r.value);
          }
        }
        subdomainCount = subdomains.size;
        subdomainSamples.push(...Array.from(subdomains).slice(0, 12));
      }
    } catch {}

    if (subdomainCount > 0) {
      signals.push({
        connectorId: "shodan",
        focusAreaId: "soc-cyber",
        title: `Shodan attack surface: ${subdomainCount} subdomains observed for ${domain}`,
        summary: `Shodan has DNS records for ${subdomainCount} subdomains on ${domain}. Sample: ${subdomainSamples.join(", ")}${subdomainCount > subdomainSamples.length ? "…" : ""}.${domainTags.length ? ` Tags: ${domainTags.join(", ")}.` : ""}`,
        source: domainPage,
      });
    }

    const ipList = Array.from(ips).slice(0, MAX_IPS);
    const hostInfos = (await Promise.all(ipList.map(lookupInternetDb))).filter(
      (h): h is InternetDbHost => h !== null,
    );

    if (hostInfos.length === 0) return signals;

    const portCount = new Map<number, number>();
    const vulnCount = new Map<string, number>();
    const cpeCount = new Map<string, number>();
    const tagCount = new Map<string, number>();

    for (const h of hostInfos) {
      for (const p of h.ports ?? []) portCount.set(p, (portCount.get(p) ?? 0) + 1);
      for (const v of h.vulns ?? []) vulnCount.set(v, (vulnCount.get(v) ?? 0) + 1);
      for (const c of h.cpes ?? []) cpeCount.set(c, (cpeCount.get(c) ?? 0) + 1);
      for (const t of h.tags ?? []) tagCount.set(t, (tagCount.get(t) ?? 0) + 1);
    }

    const topPorts = rank(portCount).slice(0, 10);
    if (topPorts.length > 0) {
      const portsStr = topPorts.map((p) => `${p.value} (${p.count})`).join(", ");
      const risky = topPorts
        .filter((p) => RISKY_PORTS[p.value])
        .map((p) => `${p.value}/${RISKY_PORTS[p.value]} (${p.count})`)
        .join(", ");
      signals.push({
        connectorId: "shodan",
        focusAreaId: "soc-cyber",
        title: `Open ports across ${hostInfos.length} sampled IPs: ${topPorts.slice(0, 5).map((p) => p.value).join(", ")}`,
        summary: `Across ${hostInfos.length} IPs of ${domain}, Shodan InternetDB observed open ports: ${portsStr}.${risky ? ` Notable admin/management ports exposed: ${risky}.` : ""}`,
        source: domainPage,
      });
    }

    for (const v of rank(vulnCount).slice(0, 12)) {
      signals.push({
        connectorId: "shodan",
        focusAreaId: "soc-cyber",
        title: `Shodan-flagged CVE: ${v.value} (${v.count} affected host${v.count === 1 ? "" : "s"})`,
        summary: `Shodan InternetDB flags ${v.count} host${v.count === 1 ? "" : "s"} of ${domain} as potentially affected by ${v.value}. Confirm patch state — InternetDB matches CVE based on detected CPE versions, so false positives are possible.`,
        source: `https://nvd.nist.gov/vuln/detail/${v.value}`,
      });
    }

    const topCpes = rank(cpeCount).slice(0, 8);
    if (topCpes.length > 0) {
      const cpeStr = topCpes.map((c) => `${c.value} (${c.count})`).join(", ");
      signals.push({
        connectorId: "shodan",
        focusAreaId: "it-cio",
        title: `Top exposed software (CPEs): ${topCpes.slice(0, 3).map((c) => c.value).join(", ")}`,
        summary: `Shodan top product/CPE facet across ${hostInfos.length} IPs of ${domain}: ${cpeStr}. Useful for tech-stack profiling and identifying legacy / end-of-life exposure.`,
        source: domainPage,
      });
    }

    const topTags = rank(tagCount).slice(0, 8);
    if (topTags.length > 0) {
      signals.push({
        connectorId: "shodan",
        focusAreaId: "soc-cyber",
        title: `Host tags observed: ${topTags.slice(0, 5).map((t) => t.value).join(", ")}`,
        summary: `Shodan tagged hosts across ${domain}'s IP set with: ${topTags.map((t) => `${t.value} (${t.count})`).join(", ")}. Tags like "cdn", "cloud", "vpn", "honeypot", "compromised" are often meaningful.`,
        source: domainPage,
      });
    }

    return signals;
  },
};
