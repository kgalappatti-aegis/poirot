import Anthropic from "@anthropic-ai/sdk";
import { Connector } from "./types";
import { FocusAreaId, RawSignal } from "../types";
import { focusPresets } from "../focus-presets";

const client = new Anthropic();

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

    const briefing = focusAreaIds
      .filter((id) => id !== "custom")
      .map((id) => {
        const p = focusPresets[id as Exclude<FocusAreaId, "custom">];
        return p ? `**${p.label}**\n${p.signals.map((s) => `  - ${s}`).join("\n")}` : "";
      })
      .filter(Boolean)
      .join("\n\n");

    const allowedFocus = [...focusAreaIds.filter((id) => id !== "custom"), "general"];

    const prompt = `Research what each peer below has publicly disclosed across the focus areas. The goal is to compare these peers against ${company.name} later, so look for adoptions, programs, leadership signals, breaches, modernization initiatives — concrete observable behavior.

Peers to research: ${peers.join(", ")}

Focus areas:

${briefing}

For each peer, hunt for recent (last 2 years) public evidence in each focus area. Be specific: dates, programs, vendors, leaders by name. Skip the target company (${company.name}).

Call submit_peer_signals with the findings.`;

    const response = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 8000,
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
                    focusAreaId: { type: "string", enum: allowedFocus },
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
        },
      ],
      messages: [{ role: "user", content: prompt }],
    });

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
