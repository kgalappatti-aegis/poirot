import Anthropic from "@anthropic-ai/sdk";
import { DiscoveredCandidate, IcpSnapshot } from "../types";
import { companyKeys, dedupeCompanies, normalizeCompanyKey, renderIcpForPrompt } from "./icp";

const client = new Anthropic();

const SYSTEM_PROMPT = `You are a prospecting researcher. Given an Ideal Customer Profile (ICP), find real companies that match it. The list feeds a sales pipeline, so every candidate must be a real, currently operating company with actual web evidence of the match — never invent or pad the list.

Search strategy — use at least 3 distinct angles:
1. Industry × geography × size lists (e.g. "mid-size regional banks in the US southeast").
2. News queries derived from each trigger signal (e.g. a trigger of "recent breach disclosure" → search breach news in the target industry).
3. Job-posting / tech-stack queries derived from the tech stack hints (companies hiring for or publicly using those technologies).

Rules:
- Only include companies you found actual web evidence for; cite the match reason concretely in whyMatch (what you found, where).
- Include the company's official website URL when you can find it.
- Skip any company on the exclusion list.
- Skip obvious mismatches on firmographics (wrong size band, wrong geography).
- Deduplicate.
- Target 15–20 candidates; fewer is fine if the ICP is narrow.

When done, call submit_candidates.`;

export async function discoverCandidates(
  snapshot: IcpSnapshot,
  exclusions: string[],
): Promise<DiscoveredCandidate[]> {
  const prompt = `${renderIcpForPrompt(snapshot)}

Exclusion list (never include these companies):
${exclusions.length > 0 ? exclusions.map((e) => `- ${e}`).join("\n") : "(none)"}

Find matching companies and call submit_candidates.`;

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
      { type: "web_search_20250305", name: "web_search", max_uses: 15 } as never,
      {
        name: "submit_candidates",
        description: "Submit the discovered candidate companies",
        input_schema: {
          type: "object",
          properties: {
            candidates: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  url: { type: "string", description: "Official website URL if found" },
                  whyMatch: {
                    type: "string",
                    description: "Concrete evidence of the ICP match, with where it was found",
                  },
                },
                required: ["name", "whyMatch"],
              },
            },
          },
          required: ["candidates"],
        },
        cache_control: { type: "ephemeral" },
      },
    ],
    messages: [{ role: "user", content: prompt }],
  });

  console.log("[anthropic-usage] prospect-discover", JSON.stringify(response.usage));

  const toolUse = response.content.find(
    (c): c is Anthropic.ToolUseBlock => c.type === "tool_use" && c.name === "submit_candidates",
  );
  if (!toolUse) return [];

  const input = toolUse.input as { candidates: DiscoveredCandidate[] };

  const excludedKeys = new Set(exclusions.map((e) => normalizeCompanyKey(e)));
  const candidates = (input.candidates ?? [])
    .filter((c) => c.name?.trim())
    .map((c) => ({ name: c.name.trim(), url: c.url?.trim() || undefined, whyMatch: c.whyMatch }))
    .filter((c) => !companyKeys(c.name, c.url).some((k) => excludedKeys.has(k)));
  return dedupeCompanies(candidates);
}
