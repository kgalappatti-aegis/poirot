import Anthropic from "@anthropic-ai/sdk";
import { BriefData, CompanyInput, FocusAreaId, RawSignal } from "./types";
import { focusLabel } from "./focus-presets";

const client = new Anthropic();

export async function synthesizeBrief(
  company: CompanyInput,
  focusAreaIds: FocusAreaId[],
  rawSignals: RawSignal[],
  peers: string[],
): Promise<BriefData> {
  const focusList = focusAreaIds.map((id) => `- ${focusLabel(id)} (${id})`).join("\n");

  const formatSignal = (s: RawSignal, i: number) =>
    `[${i + 1}] (${s.connectorId} → ${s.focusAreaId}${s.peer ? ` → peer:${s.peer}` : ""}) ${s.title}\n    ${s.summary}${s.source ? `\n    source: ${s.source}` : ""}${s.date ? `\n    date: ${s.date}` : ""}`;

  const targetSignals = rawSignals.filter((s) => s.kind !== "peer-pattern");
  const peerSignals = rawSignals.filter((s) => s.kind === "peer-pattern");

  const targetBlock = targetSignals.length
    ? targetSignals.map(formatSignal).join("\n\n")
    : "(none)";
  const peerBlock = peerSignals.length
    ? peerSignals.map(formatSignal).join("\n\n")
    : "(none)";

  const peerList = peers.length > 0 ? peers.join(", ") : "(no peers identified)";

  const prompt = `You are preparing a demo brief for a salesperson about a target company. Synthesize the raw signals below into a structured brief with two distinct sections: target-company findings AND sector/peer comparison insights.

Target company: ${company.name}
URL: ${company.url}
Peer set for sector comparison: ${peerList}

Selected focus areas:
${focusList}

---

TARGET-COMPANY signals (research about ${company.name} directly):

${targetBlock}

---

PEER signals (research about competitors/peers, for sector comparison):

${peerBlock}

---

Your job:

1. **Snapshot** — write a company snapshot (industry, size, headquarters, notable facts). Include the peer list in the snapshot.peers field.

2. **Findings** — convert TARGET signals into structured findings. Group by focus area. Severity-rate each:
   - high: recent, concrete, directly relevant pain
   - medium: suggestive signal that supports a hypothesis
   - low: background context worth knowing

3. **Sector insights** — analyze PEER signals to find PATTERNS across peers, then compare to the target. For each pattern:
   - pattern: what peers are doing (e.g., "Peers have adopted phishing-resistant MFA")
   - peersExhibiting: which specific peers (subset of the peer list)
   - targetStance: what the target has or hasn't done re: this pattern
   - gap: "behind" (target lags), "ahead" (target leads), or "parity"
   - severity: how demo-relevant the gap is
   - evidence: 1-2 sentences justifying
   - sources: list of source URLs
   Only include sector insights where there's a real comparable pattern. Don't pad. If a focus area has no peer pattern worth showing, omit it.

4. **Talking points** — 3-5 lines the demo-giver should lead with. Mix the strongest target findings with the strongest sector insights — peer-gap talking points are often the most persuasive.

Deduplicate. Discard noise. Call submit_brief.`;

  const response = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 8000,
    tools: [
      {
        name: "submit_brief",
        description: "Submit the final structured demo brief",
        input_schema: {
          type: "object",
          properties: {
            snapshot: {
              type: "object",
              properties: {
                oneLiner: { type: "string" },
                industry: { type: "string" },
                sizeEstimate: { type: "string" },
                headquarters: { type: "string" },
                notable: { type: "array", items: { type: "string" } },
                peers: { type: "array", items: { type: "string" } },
              },
              required: ["oneLiner", "industry", "sizeEstimate", "headquarters", "notable", "peers"],
            },
            findings: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  focusAreaId: { type: "string" },
                  title: { type: "string" },
                  severity: { type: "string", enum: ["high", "medium", "low"] },
                  evidence: { type: "string" },
                  source: { type: "string" },
                  date: { type: "string" },
                },
                required: ["focusAreaId", "title", "severity", "evidence"],
              },
            },
            sectorInsights: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  focusAreaId: { type: "string" },
                  pattern: { type: "string" },
                  peersExhibiting: { type: "array", items: { type: "string" } },
                  targetStance: { type: "string" },
                  gap: { type: "string", enum: ["behind", "ahead", "parity"] },
                  severity: { type: "string", enum: ["high", "medium", "low"] },
                  evidence: { type: "string" },
                  sources: { type: "array", items: { type: "string" } },
                },
                required: [
                  "focusAreaId",
                  "pattern",
                  "peersExhibiting",
                  "targetStance",
                  "gap",
                  "severity",
                  "evidence",
                  "sources",
                ],
              },
            },
            talkingPoints: { type: "array", items: { type: "string" } },
          },
          required: ["snapshot", "findings", "sectorInsights", "talkingPoints"],
        },
      },
    ],
    messages: [{ role: "user", content: prompt }],
  });

  const toolUse = response.content.find(
    (c): c is Anthropic.ToolUseBlock => c.type === "tool_use" && c.name === "submit_brief",
  );
  if (!toolUse) throw new Error("Synthesis did not produce a brief");

  return toolUse.input as BriefData;
}
