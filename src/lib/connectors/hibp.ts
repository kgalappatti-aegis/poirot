import { Connector } from "./types";
import { RawSignal } from "../types";

interface HibpBreach {
  Name: string;
  Title: string;
  Domain: string;
  BreachDate: string;
  PwnCount: number;
  Description: string;
  DataClasses: string[];
}

export const hibpConnector: Connector = {
  id: "hibp",
  label: "Have I Been Pwned",
  description: "Known breaches affecting the company domain",
  authMode: "api-key",
  requiredEnvVars: ["HIBP_API_KEY"],
  servesFocusAreas: ["soc-cyber", "data-protection"],
  isConfigured: () => !!process.env.HIBP_API_KEY,
  async fetch(company): Promise<RawSignal[]> {
    const key = process.env.HIBP_API_KEY;
    if (!key) return [];

    const domain = new URL(
      company.url.startsWith("http") ? company.url : `https://${company.url}`,
    ).hostname.replace(/^www\./, "");

    let res: Response;
    try {
      res = await fetch(`https://haveibeenpwned.com/api/v3/breaches?domain=${encodeURIComponent(domain)}`, {
        headers: { "hibp-api-key": key, "user-agent": "poirot" },
      });
    } catch {
      return [];
    }
    if (!res.ok) return [];

    const breaches = (await res.json()) as HibpBreach[];
    return breaches.map((b) => ({
      connectorId: "hibp",
      focusAreaId: "soc-cyber",
      title: `Breach: ${b.Title} (${b.BreachDate})`,
      summary: `${b.PwnCount.toLocaleString()} accounts exposed. Data classes: ${b.DataClasses.join(", ")}. ${b.Description.replace(/<[^>]+>/g, "")}`,
      source: `https://haveibeenpwned.com/Breach/${b.Name}`,
      date: b.BreachDate,
    }));
  },
};
