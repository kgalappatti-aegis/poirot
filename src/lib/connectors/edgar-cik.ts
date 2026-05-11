const UA = "Poirot demo-prep research (contact: change-me@example.com)";

interface TickerRow {
  cik_str: number;
  ticker: string;
  title: string;
}

let tickersCache: TickerRow[] | null = null;
let tickersPromise: Promise<TickerRow[]> | null = null;

async function loadTickers(): Promise<TickerRow[]> {
  if (tickersCache) return tickersCache;
  if (tickersPromise) return tickersPromise;

  tickersPromise = (async () => {
    const res = await fetch("https://www.sec.gov/files/company_tickers.json", {
      headers: { "User-Agent": UA },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as Record<string, TickerRow>;
    tickersCache = Object.values(data);
    return tickersCache;
  })();
  return tickersPromise;
}

export async function resolveCik(companyName: string, companyUrl?: string): Promise<string | null> {
  const tickers = await loadTickers();
  if (tickers.length === 0) return null;

  const normalized = companyName.toLowerCase().trim();

  const exact = tickers.find((t) => t.title.toLowerCase() === normalized);
  if (exact) return String(exact.cik_str).padStart(10, "0");

  const wordMatch = tickers.find((t) => {
    const title = t.title.toLowerCase();
    return (
      title.startsWith(normalized + " ") ||
      title.startsWith(normalized + ",") ||
      title === normalized
    );
  });
  if (wordMatch) return String(wordMatch.cik_str).padStart(10, "0");

  if (companyUrl) {
    try {
      const host = new URL(
        companyUrl.startsWith("http") ? companyUrl : `https://${companyUrl}`,
      ).hostname.replace(/^www\./, "");
      const tld = host.split(".").slice(-2, -1)[0]?.toLowerCase();
      if (tld) {
        const hostMatch = tickers.find((t) => t.title.toLowerCase().includes(tld));
        if (hostMatch) return String(hostMatch.cik_str).padStart(10, "0");
      }
    } catch {}
  }

  const substring = tickers.find((t) => t.title.toLowerCase().includes(normalized));
  if (substring) return String(substring.cik_str).padStart(10, "0");

  return null;
}
