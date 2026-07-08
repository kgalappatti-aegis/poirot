import { CompanyInput, IcpPersonaId, ProspectContact } from "../types";
import { companyDomain } from "./icp";

const SEARCH_URL = "https://api.apollo.io/api/v1/mixed_people/api_search";
const MAX_CONTACTS_PER_COMPANY = 6;

/**
 * Titles queried per persona. include_similar_titles widens the net; attribution
 * back to a persona is keyword-based (see matchPersona), so keep these distinctive.
 */
const PERSONA_TITLES: Record<IcpPersonaId, string[]> = {
  ciso: ["Chief Information Security Officer", "CISO"],
  cto: ["Chief Technology Officer", "CTO"],
  cdo: ["Chief Data Officer"],
  "vp-security": [
    "VP of Security",
    "Vice President of Information Security",
    "Director of Security",
    "Head of Security",
  ],
  "vp-engineering": [
    "VP of Engineering",
    "Vice President of Engineering",
    "Director of Engineering",
    "Head of Engineering",
  ],
  "vp-data": ["VP of Data", "Director of Data", "Head of Data Platform"],
  "director-ai": ["Director of AI", "Head of AI", "VP of AI", "Chief AI Officer"],
  "data-architect": ["Data Architect", "Enterprise Data Architect"],
  "solutions-architect": ["Solutions Architect", "Principal Solutions Architect"],
  "security-analyst": ["Security Analyst", "SOC Analyst"],
  "data-engineer": ["Data Engineer", "Staff Data Engineer"],
  "platform-engineer": ["Platform Engineer", "Staff Platform Engineer"],
};

export function apolloConfigured(): boolean {
  return !!process.env.APOLLO_API_KEY;
}

function matchPersona(title: string, personas: IcpPersonaId[]): IcpPersonaId | null {
  const t = title.toLowerCase();
  for (const persona of personas) {
    if (PERSONA_TITLES[persona].some((candidate) => t.includes(candidate.toLowerCase()))) {
      return persona;
    }
  }
  // Looser second pass: match on the distinctive keyword pairs of each persona
  const keywordSets: Partial<Record<IcpPersonaId, string[][]>> = {
    ciso: [["chief", "security"]],
    cto: [["chief", "technology"]],
    cdo: [["chief", "data"]],
    "vp-security": [["security"]],
    "vp-engineering": [["engineering"]],
    "vp-data": [["data"]],
    "director-ai": [["ai"], ["artificial intelligence"], ["machine learning"]],
  };
  for (const persona of personas) {
    const sets = keywordSets[persona];
    if (sets?.some((words) => words.every((w) => t.includes(w)))) return persona;
  }
  return null;
}

interface ApolloPerson {
  name?: string;
  first_name?: string;
  last_name?: string;
  title?: string;
  linkedin_url?: string;
}

/**
 * Contact lookup via Apollo's people-search endpoint (no credits consumed;
 * deliberately never requests emails/phones). Degrades gracefully: returns []
 * when unconfigured, when the company has no usable domain, on plan
 * restrictions (403 on free plans), or on any request failure.
 */
export async function findApolloContacts(
  company: CompanyInput,
  personas: IcpPersonaId[],
): Promise<ProspectContact[]> {
  if (!apolloConfigured() || personas.length === 0) return [];
  const domain = companyDomain(company.url);
  if (!domain) return [];

  const titles = [...new Set(personas.flatMap((p) => PERSONA_TITLES[p]))];

  let res: Response;
  try {
    res = await fetch(SEARCH_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.APOLLO_API_KEY!,
      },
      body: JSON.stringify({
        person_titles: titles,
        include_similar_titles: true,
        q_organization_domains_list: [domain],
        per_page: 25,
      }),
    });
  } catch (e) {
    console.error("[apollo] request failed", e instanceof Error ? e.message : e);
    return [];
  }

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    if (res.status === 403) {
      console.log("[apollo] people search not available on current plan — skipping");
    } else {
      console.error(`[apollo] search failed (${res.status})`, body.slice(0, 200));
    }
    return [];
  }

  const json = (await res.json()) as { people?: ApolloPerson[]; contacts?: ApolloPerson[] };
  const people = [...(json.people ?? []), ...(json.contacts ?? [])];

  const contacts: ProspectContact[] = [];
  const seen = new Set<string>();
  for (const p of people) {
    const name = p.name?.trim() || [p.first_name, p.last_name].filter(Boolean).join(" ").trim();
    const title = p.title?.trim();
    if (!name || !title) continue;
    const nameKey = name.toLowerCase();
    if (seen.has(nameKey)) continue;
    const personaId = matchPersona(title, personas);
    if (!personaId) continue;
    seen.add(nameKey);
    contacts.push({
      personaId,
      name,
      title,
      evidence: `Apollo directory match: ${title} at ${company.name}`,
      source: p.linkedin_url || undefined,
      confidence: "high",
    });
    if (contacts.length >= MAX_CONTACTS_PER_COMPANY) break;
  }
  return contacts;
}
