import { Connector } from "./types";
import { CompanyInput, FocusAreaId, RawSignal } from "../types";
import { edgarSignalsByFocus, focusAreasUsingEdgar, EdgarQuery } from "./edgar-signals";
import { resolveCik } from "./edgar-cik";

const UA = "Poirot demo-prep research (contact: change-me@example.com)";

interface EdgarHit {
  _id?: string;
  _source: {
    display_names?: string[];
    form?: string;
    file_date?: string;
    adsh?: string;
    ciks?: string[];
  };
}

interface EdgarResponse {
  hits?: { hits?: EdgarHit[] };
}

async function runQuery(
  cik: string,
  companyLabel: string,
  query: EdgarQuery,
  focusAreaId: FocusAreaId,
): Promise<RawSignal[]> {
  const q = query.phrases.join(" OR ");

  const url = new URL("https://efts.sec.gov/LATEST/search-index");
  url.searchParams.set("q", q);
  url.searchParams.set("ciks", cik);
  url.searchParams.set("forms", query.forms.join(","));
  url.searchParams.set("dateRange", "custom");
  const today = new Date();
  const twoYearsAgo = new Date(today.getFullYear() - 2, today.getMonth(), today.getDate());
  url.searchParams.set("startdt", twoYearsAgo.toISOString().slice(0, 10));
  url.searchParams.set("enddt", today.toISOString().slice(0, 10));

  let res: Response;
  try {
    res = await fetch(url.toString(), { headers: { "User-Agent": UA } });
  } catch {
    return [];
  }
  if (!res.ok) return [];

  const data = (await res.json()) as EdgarResponse;
  const hits = data.hits?.hits ?? [];

  return hits.slice(0, 5).map((h) => {
    const accession = h._source.adsh?.replace(/-/g, "") ?? "";
    const hitCik = h._source.ciks?.[0] ?? accession.slice(0, 10);
    const filingUrl =
      hitCik && h._source.adsh
        ? `https://www.sec.gov/Archives/edgar/data/${parseInt(hitCik, 10)}/${accession}/${h._source.adsh}-index.htm`
        : undefined;

    return {
      connectorId: "edgar",
      focusAreaId,
      title: `${query.signalType}: ${h._source.form ?? "filing"} (${h._source.file_date ?? "no date"})`,
      summary: `${h._source.display_names?.[0] ?? companyLabel} filed a ${h._source.form ?? "filing"} on ${h._source.file_date ?? "unknown"} matching query "${q}". Signal type: ${query.signalType}. ${query.rationale}.`,
      source: filingUrl,
      date: h._source.file_date,
    } satisfies RawSignal;
  });
}

export const edgarConnector: Connector = {
  id: "edgar",
  label: "SEC EDGAR (targeted)",
  description: "Focus-area-specific SEC filing queries: 8-K Item 1.05, 5.02, 2.05; risk-factor language; CapEx/DSO/covenants",
  authMode: "none",
  requiredEnvVars: [],
  servesFocusAreas: focusAreasUsingEdgar(),
  isConfigured: () => true,
  async fetch(company: CompanyInput, focusAreaIds): Promise<RawSignal[]> {
    const queries: Array<{ focusAreaId: FocusAreaId; query: EdgarQuery }> = [];
    for (const id of focusAreaIds) {
      const queriesForArea = edgarSignalsByFocus[id];
      if (!queriesForArea) continue;
      for (const q of queriesForArea) queries.push({ focusAreaId: id, query: q });
    }
    if (queries.length === 0) return [];

    const cik = await resolveCik(company.name, company.url);
    if (!cik) return [];

    const results = await Promise.all(
      queries.map(({ focusAreaId, query }) => runQuery(cik, company.name, query, focusAreaId)),
    );
    return results.flat();
  },
};
