import { Connector } from "./types";
import { RawSignal } from "../types";

export const crunchbaseConnector: Connector = {
  id: "crunchbase",
  label: "Crunchbase",
  description: "Funding rounds, headcount, leadership, acquisitions",
  authMode: "api-key",
  requiredEnvVars: ["CRUNCHBASE_API_KEY"],
  servesFocusAreas: ["finance-cfo", "hr-people", "it-cio"],
  isConfigured: () => !!process.env.CRUNCHBASE_API_KEY,
  async fetch(company): Promise<RawSignal[]> {
    const key = process.env.CRUNCHBASE_API_KEY;
    if (!key) return [];

    const domain = new URL(
      company.url.startsWith("http") ? company.url : `https://${company.url}`,
    ).hostname.replace(/^www\./, "");

    const body = {
      field_ids: [
        "identifier",
        "short_description",
        "num_employees_enum",
        "last_funding_total",
        "last_funding_type",
        "last_funding_at",
        "founded_on",
        "location_identifiers",
        "categories",
        "website",
      ],
      query: [{ type: "predicate", field_id: "website_url", operator_id: "domain_eq", values: [domain] }],
      limit: 1,
    };

    let res: Response;
    try {
      res = await fetch("https://api.crunchbase.com/api/v4/searches/organizations", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Cb-User-Key": key },
        body: JSON.stringify(body),
      });
    } catch {
      return [];
    }
    if (!res.ok) return [];

    const data = (await res.json()) as { entities?: Array<{ properties: Record<string, unknown> }> };
    const entity = data.entities?.[0];
    if (!entity) return [];

    const p = entity.properties;
    const signals: RawSignal[] = [];

    if (p.num_employees_enum) {
      signals.push({
        connectorId: "crunchbase",
        focusAreaId: "hr-people",
        title: `Headcount band: ${p.num_employees_enum}`,
        summary: `Crunchbase reports headcount band ${p.num_employees_enum} for ${company.name}.`,
      });
    }
    if (p.last_funding_type) {
      signals.push({
        connectorId: "crunchbase",
        focusAreaId: "finance-cfo",
        title: `Last funding: ${p.last_funding_type}`,
        summary: `${p.last_funding_type} round on ${p.last_funding_at ?? "unknown date"}; total raised reported as ${JSON.stringify(p.last_funding_total)}.`,
        date: p.last_funding_at as string | undefined,
      });
    }
    if (p.short_description) {
      signals.push({
        connectorId: "crunchbase",
        focusAreaId: "general",
        title: "Crunchbase description",
        summary: String(p.short_description),
      });
    }
    return signals;
  },
};
