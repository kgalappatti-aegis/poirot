import Anthropic from "@anthropic-ai/sdk";
import {
  CompanyInput,
  IcpSnapshot,
  ProspectData,
  ProspectTier,
} from "../types";
import { renderIcpForPrompt } from "./icp";

const client = new Anthropic();

const SYSTEM_PROMPT = `You evaluate ONE company against an Ideal Customer Profile (ICP) for a sales team, using web research. Your output drives whether a salesperson spends time on this account, so evidence quality matters more than a flattering score.

What to assess:

1. **Firmographic criteria** — assess EVERY criterion in the ICP individually (industries, employee count, geography, revenue band, tech stack). Mark each met: "yes", "partial", "no", or "unknown". "unknown" is a legitimate answer — never fabricate evidence. Cite a source per assessment when you have one.

2. **Trigger signals** — check each ICP trigger signal against recent news / filings / postings for this company. Only report triggers with dated, concrete evidence.

3. **Disqualifiers** — check each ICP disqualifier. Only report confirmed hits with evidence.

4. **Persona contacts** — for each target persona in the ICP, try to identify who likely holds that role at this company, using PUBLIC sources only. Run targeted searches per persona, e.g. \`site:linkedin.com/in "Chief Information Security Officer" "<company>"\` and \`"<company>" CISO announcement\` — public LinkedIn profiles, press releases, conference bios, and the company's leadership page are the best sources. Report name, exact title, the evidence, and a confidence level; when the person's public LinkedIn profile URL appears in results, use it as the source. NEVER include emails, phone numbers, or other contact details — names and titles only. Skip personas you can't find; do not guess names.

5. **Company snapshot** — one-liner, industry, size estimate, headquarters.

Scoring rubric (0–100):
- Firmographic fit is the base: all criteria "yes" ≈ 70; "partial"/"unknown" reduce proportionally; a clear "no" on a core criterion (industry, size) caps the base low.
- Each trigger signal found adds 5–15 depending on recency and strength.
- Any confirmed disqualifier caps the tier at "weak" regardless of score.
- Tier: strong ≈ 70+, moderate ≈ 40–69, weak < 40 (or any disqualifier hit).

Web presence: if the company has little or no findable web footprint, set webPresence to "thin" or "none", score conservatively, and say so explicitly in the rationale — a low-confidence score must read as low-confidence.

When done, call submit_prospect_assessment.`;

export interface ScoredProspect {
  score: number;
  tier: ProspectTier;
  data: ProspectData;
}

export async function scoreProspect(
  company: CompanyInput,
  snapshot: IcpSnapshot,
): Promise<ScoredProspect> {
  const prompt = `${renderIcpForPrompt(snapshot)}

---

Company to evaluate: ${company.name}${company.url ? `\nWebsite: ${company.url}` : ""}

Research this company against the ICP above and call submit_prospect_assessment.`;

  const response = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 8000,
    system: [
      {
        type: "text",
        text: SYSTEM_PROMPT,
        cache_control: { type: "ephemeral" },
      },
    ],
    tools: [
      { type: "web_search_20250305", name: "web_search", max_uses: 8 } as never,
      {
        name: "submit_prospect_assessment",
        description: "Submit the ICP fit assessment for this company",
        input_schema: {
          type: "object",
          properties: {
            score: { type: "integer", minimum: 0, maximum: 100 },
            tier: { type: "string", enum: ["strong", "moderate", "weak"] },
            snapshot: {
              type: "object",
              properties: {
                oneLiner: { type: "string" },
                industry: { type: "string" },
                sizeEstimate: { type: "string" },
                headquarters: { type: "string" },
              },
              required: ["oneLiner", "industry", "sizeEstimate", "headquarters"],
            },
            criterionAssessments: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  criterion: { type: "string" },
                  met: { type: "string", enum: ["yes", "partial", "no", "unknown"] },
                  evidence: { type: "string" },
                  source: { type: "string" },
                },
                required: ["criterion", "met", "evidence"],
              },
            },
            triggersFound: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  trigger: { type: "string" },
                  evidence: { type: "string" },
                  source: { type: "string" },
                  date: { type: "string" },
                },
                required: ["trigger", "evidence"],
              },
            },
            disqualifiersHit: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  disqualifier: { type: "string" },
                  evidence: { type: "string" },
                  source: { type: "string" },
                },
                required: ["disqualifier", "evidence"],
              },
            },
            contacts: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  personaId: { type: "string", enum: snapshot.targetPersonas },
                  name: { type: "string" },
                  title: { type: "string" },
                  evidence: { type: "string" },
                  source: { type: "string" },
                  confidence: { type: "string", enum: ["high", "medium", "low"] },
                },
                required: ["personaId", "name", "title", "evidence", "confidence"],
              },
            },
            rationale: { type: "string" },
            webPresence: { type: "string", enum: ["normal", "thin", "none"] },
          },
          required: ["score", "tier", "snapshot", "criterionAssessments", "rationale", "webPresence"],
        },
        cache_control: { type: "ephemeral" },
      },
    ],
    messages: [{ role: "user", content: prompt }],
  });

  console.log("[anthropic-usage] prospect-score", JSON.stringify(response.usage));

  const toolUse = response.content.find(
    (c): c is Anthropic.ToolUseBlock =>
      c.type === "tool_use" && c.name === "submit_prospect_assessment",
  );
  if (!toolUse) throw new Error(`Scoring produced no assessment for ${company.name}`);

  const input = toolUse.input as {
    score: number;
    tier: ProspectTier;
    snapshot: ProspectData["snapshot"];
    criterionAssessments?: ProspectData["criterionAssessments"];
    triggersFound?: ProspectData["triggersFound"];
    disqualifiersHit?: ProspectData["disqualifiersHit"];
    contacts?: ProspectData["contacts"];
    rationale: string;
    webPresence: ProspectData["webPresence"];
  };

  const score = Math.max(0, Math.min(100, Math.round(input.score)));
  const disqualifiersHit = input.disqualifiersHit ?? [];
  const tier: ProspectTier = disqualifiersHit.length > 0 ? "weak" : input.tier;

  return {
    score,
    tier,
    data: {
      snapshot: input.snapshot,
      criterionAssessments: input.criterionAssessments ?? [],
      triggersFound: input.triggersFound ?? [],
      disqualifiersHit,
      contacts: input.contacts ?? [],
      rationale: input.rationale,
      webPresence: input.webPresence,
    },
  };
}
