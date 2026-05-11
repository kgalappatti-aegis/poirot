import Anthropic from "@anthropic-ai/sdk";
import { BriefData, CompanyInput, FocusAreaId, PersonaSelection, RawSignal } from "./types";
import { focusLabel } from "./focus-presets";
import { personaGuide, personaLabel } from "./persona-presets";

const client = new Anthropic();

const SYSTEM_PROMPT = `You synthesize raw research signals into a structured demo brief for a specific persona at a target company. The brief is read by a salesperson (AE or SE) right before they walk into a meeting with that persona — every section must be operational, not background reading.

The brief is persona-aware. The persona is the SINGLE most important shaping factor: it must change the language, what gets emphasized, the talking points, the questions, and the objections. Two briefs for the same company on the same focus areas, for different personas, should read very differently.

Sections you produce (call submit_brief):

1. **Snapshot** — company-level facts (industry, size, headquarters, notable). Static across personas. Include peer list in snapshot.peers.

2. **Persona context** — 2-3 sentences explaining who this persona is AT THIS company specifically (e.g., who currently holds the role if known from signals, what they're under pressure to deliver right now, their recent public statements). Tie the persona guide to the company's actual situation. This is NOT generic — bring in signals.

3. **Findings** — convert TARGET signals into structured findings. Group by focus area. Severity-rate each:
   - high: recent, concrete, directly relevant to THIS persona's accountabilities
   - medium: suggestive signal that supports a hypothesis the persona would care about
   - low: background context the persona might want to know

4. **Sector insights** — only include if PEER signals are present. Analyze PEER signals to find PATTERNS across peers, then compare to the target. For each: pattern, peersExhibiting, targetStance, gap (behind/ahead/parity), severity, evidence, sources. Skip if no peer signals were provided.

5. **Talking points** — 3-5 lines the demo-giver should lead with. THIS IS THE PRIMARY SALES TOOL. The persona must change these dramatically. Each talking point should:
   - Reference a concrete signal (recent event, peer move, finding)
   - Connect that signal to something this persona is measured on
   - Be phrased in the persona's language (use their vocabulary from the persona guide)
   - Be something you'd actually say in the meeting, not a paragraph

6. **Suggested questions** (only if requested) — 3-5 questions the salesperson should ASK this persona to draw them out. The questions should:
   - Sound smart by referencing what you already know from signals
   - Surface objections before they become deal-blockers
   - Move the conversation from generic to specific

7. **Likely objections + handling** (only if requested) — 3-5 objections this specific persona is likely to raise about a vendor pitch in their focus areas, plus a one-line handling note. Use the persona's typical objection themes (from the guide) and the company's actual situation.

Rules:
- Deduplicate.
- Discard noise.
- Talking points / questions / objections are PERSONA-AWARE. If the only thing that changes when you swap personas is the label, you've failed.
- Never invent signals not present in the input.
- Be specific. Vague is the failure mode.

Call submit_brief.`;

interface SynthesizeOptions {
  persona: PersonaSelection;
  includeQuestions: boolean;
  includeObjections: boolean;
}

export async function synthesizeBrief(
  company: CompanyInput,
  focusAreaIds: FocusAreaId[],
  rawSignals: RawSignal[],
  peers: string[],
  options: SynthesizeOptions,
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
    : "(none — sector peer analysis was not requested for this brief)";

  const peerList = peers.length > 0 ? peers.join(", ") : "(no peers identified)";

  const personaName = personaLabel(options.persona.id, options.persona.customTitle);
  const personaGuideText = personaGuide(options.persona.id, options.persona.customTitle);

  const sectionsRequested: string[] = [
    "snapshot",
    "personaContext",
    "findings",
    peerSignals.length > 0 ? "sectorInsights" : null,
    "talkingPoints",
    options.includeQuestions ? "suggestedQuestions" : null,
    options.includeObjections ? "likelyObjections" : null,
  ].filter((s): s is string => s !== null);

  const prompt = `Target company: ${company.name}
URL: ${company.url}
Persona this brief is FOR: ${personaName}

Persona guide (use this to shape language, talking points, questions, objections):
${personaGuideText}

Peer set for sector comparison: ${peerList}

Selected focus areas:
${focusList}

Sections to include in submit_brief: ${sectionsRequested.join(", ")}

---

TARGET-COMPANY signals (research about ${company.name} directly):

${targetBlock}

---

PEER signals (research about competitors/peers, for sector comparison):

${peerBlock}`;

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
            personaContext: {
              type: "string",
              description: "2-3 sentences explaining who this persona is at this company specifically",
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
            talkingPoints: {
              type: "array",
              items: { type: "string" },
              description: "3-5 persona-aware talking points — the actionable core of the brief",
            },
            suggestedQuestions: {
              type: "array",
              items: { type: "string" },
              description: "3-5 questions to ask the persona; only populate if requested in sections",
            },
            likelyObjections: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  objection: { type: "string" },
                  handling: { type: "string" },
                },
                required: ["objection", "handling"],
              },
              description: "3-5 likely objections + how to handle; only populate if requested in sections",
            },
          },
          required: ["snapshot", "personaContext", "findings", "talkingPoints"],
        },
        cache_control: { type: "ephemeral" },
      },
    ],
    messages: [{ role: "user", content: prompt }],
  });

  console.log("[anthropic-usage] synthesize", JSON.stringify(response.usage));

  const toolUse = response.content.find(
    (c): c is Anthropic.ToolUseBlock => c.type === "tool_use" && c.name === "submit_brief",
  );
  if (!toolUse) throw new Error("Synthesis did not produce a brief");

  const raw = toolUse.input as Omit<BriefData, "persona"> & { sectorInsights?: BriefData["sectorInsights"] };

  return {
    ...raw,
    sectorInsights: raw.sectorInsights ?? [],
    persona: {
      id: options.persona.id,
      label: personaName,
      customTitle: options.persona.customTitle,
    },
  };
}
