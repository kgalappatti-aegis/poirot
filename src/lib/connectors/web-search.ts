import Anthropic from "@anthropic-ai/sdk";
import { Connector } from "./types";
import { CompanyInput, FocusAreaId, RawSignal } from "../types";
import { focusPresets } from "../focus-presets";

const client = new Anthropic();

export const webSearchConnector: Connector = {
  id: "web-search",
  label: "Web search (Claude)",
  description: "General web research via Claude's web_search tool",
  authMode: "api-key",
  requiredEnvVars: ["ANTHROPIC_API_KEY"],
  servesFocusAreas: "all",
  isConfigured: () => !!process.env.ANTHROPIC_API_KEY,
  async fetch(company, focusAreaIds, ctx): Promise<RawSignal[]> {
    const briefing = focusAreaIds
      .filter((id) => id !== "custom")
      .map((id) => {
        const p = focusPresets[id as Exclude<FocusAreaId, "custom">];
        return p ? `**${p.label}**\n${p.signals.map((s) => `  - ${s}`).join("\n")}` : "";
      })
      .filter(Boolean)
      .join("\n\n");

    const customBlock = ctx.customSignals
      ? `\n\n**Custom signals to also research:**\n${ctx.customSignals}`
      : "";

    const prompt = `Research the company below using web search. Return raw findings only — do not rate severity, do not synthesize.

Company: ${company.name}
URL: ${company.url}

Hunt for evidence on these focus areas:

${briefing}${customBlock}

After your research, call the submit_signals tool with the findings. Each signal should be a concrete, evidenced observation with a source URL.`;

    const response = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 8000,
      tools: [
        { type: "web_search_20250305", name: "web_search", max_uses: 8 } as never,
        {
          name: "submit_signals",
          description: "Submit raw research findings",
          input_schema: {
            type: "object",
            properties: {
              signals: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    focusAreaId: {
                      type: "string",
                      enum: [...focusAreaIds.filter((id) => id !== "custom"), "general"],
                    },
                    title: { type: "string" },
                    summary: { type: "string" },
                    source: { type: "string" },
                    date: { type: "string" },
                  },
                  required: ["focusAreaId", "title", "summary"],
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
      (c): c is Anthropic.ToolUseBlock => c.type === "tool_use" && c.name === "submit_signals",
    );
    if (!toolUse) return [];

    const input = toolUse.input as {
      signals: Array<{
        focusAreaId: string;
        title: string;
        summary: string;
        source?: string;
        date?: string;
      }>;
    };

    return input.signals.map((s) => ({
      connectorId: "web-search",
      focusAreaId: s.focusAreaId as RawSignal["focusAreaId"],
      title: s.title,
      summary: s.summary,
      source: s.source,
      date: s.date,
    }));
  },
};
