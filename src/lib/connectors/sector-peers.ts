import Anthropic from "@anthropic-ai/sdk";
import { Connector } from "./types";
import { RawSignal } from "../types";
import { ALL_FOCUS_AREA_IDS, FOCUS_PRESETS_REFERENCE } from "../anthropic-shared";

const client = new Anthropic();

const SYSTEM_PROMPT = `You research what a company's peers/competitors have publicly disclosed, so a salesperson can later compare those peers against a target company. Look for adoptions, programs, leadership signals, breaches, modernization initiatives — concrete observable behavior with dates, vendors, and leaders by name.

Constraints:
- Only count public evidence from the last 2 years.
- Skip the target company; only research the listed peers.
- Be specific. Vague "company is investing in X" with no dated source is noise.

Focus area reference (you'll be told which subset to research):

${FOCUS_PRESETS_REFERENCE}

When done, call submit_peer_signals.`;

export const sectorPeersConnector: Connector = {
  id: "sector-peers",
  label: "Sector peer comparison",
  description: "What peers in the same sector have publicly disclosed across the selected focus areas",
  authMode: "api-key",
  requiredEnvVars: ["ANTHROPIC_API_KEY"],
  servesFocusAreas: "all",
  isConfigured: () => !!process.env.ANTHROPIC_API_KEY,
  async fetch(company, focusAreaIds, ctx): Promise<RawSignal[]> {
    const peers = ctx.peers ?? [];
    if (peers.length === 0) return [];

    const selectedIds = focusAreaIds.filter((id) => id !== "custom");

    const prompt = `Target company (do NOT research, only used to exclude): ${company.name}
Peers to research: ${peers.join(", ")}

Focus areas to cover (see reference in system prompt):
${selectedIds.map((id) => `- ${id}`).join("\n")}

Call submit_peer_signals with the findings.`;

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
          name: "submit_peer_signals",
          description: "Submit raw peer research findings",
          input_schema: {
            type: "object",
            properties: {
              signals: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    peer: { type: "string" },
                    focusAreaId: { type: "string", enum: ALL_FOCUS_AREA_IDS },
                    title: { type: "string" },
                    summary: { type: "string" },
                    source: { type: "string" },
                    date: { type: "string" },
                  },
                  required: ["peer", "focusAreaId", "title", "summary"],
                },
              },
            },
            required: ["signals"],
          },
          cache_control: { type: "ephemeral" },
        },
      ],
      messages: [{ role: "user", content: prompt }],
    });

    console.log("[anthropic-usage] sector-peers", JSON.stringify(response.usage));

    const toolUse = response.content.find(
      (c): c is Anthropic.ToolUseBlock =>
        c.type === "tool_use" && c.name === "submit_peer_signals",
    );
    if (!toolUse) return [];

    const input = toolUse.input as {
      signals: Array<{
        peer: string;
        focusAreaId: string;
        title: string;
        summary: string;
        source?: string;
        date?: string;
      }>;
    };

    return input.signals.map((s) => ({
      connectorId: "sector-peers",
      kind: "peer-pattern" as const,
      focusAreaId: s.focusAreaId as RawSignal["focusAreaId"],
      peer: s.peer,
      title: `[${s.peer}] ${s.title}`,
      summary: s.summary,
      source: s.source,
      date: s.date,
    }));
  },
};
