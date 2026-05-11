import Anthropic from "@anthropic-ai/sdk";
import { Connector } from "./types";
import { RawSignal } from "../types";
import { ALL_FOCUS_AREA_IDS, FOCUS_PRESETS_REFERENCE } from "../anthropic-shared";

const client = new Anthropic();

const SYSTEM_PROMPT = `You research companies using web search for pre-sales demo preparation. Your job: hunt for concrete, evidenced observations across the focus areas the user names. Return raw findings only — do NOT rate severity, do NOT synthesize, do NOT editorialize.

Each signal you submit must include a source URL when possible. Skip rumor and aggregated commentary; prefer primary sources (filings, official posts, dated articles).

Focus area reference (you'll be told which subset to actually research):

${FOCUS_PRESETS_REFERENCE}

When you're done researching, call submit_signals with the findings.`;

export const webSearchConnector: Connector = {
  id: "web-search",
  label: "Web search (Claude)",
  description: "General web research via Claude's web_search tool",
  authMode: "api-key",
  requiredEnvVars: ["ANTHROPIC_API_KEY"],
  servesFocusAreas: "all",
  isConfigured: () => !!process.env.ANTHROPIC_API_KEY,
  async fetch(company, focusAreaIds, ctx): Promise<RawSignal[]> {
    const selectedIds = focusAreaIds.filter((id) => id !== "custom");
    const customBlock = ctx.customSignals
      ? `\n\nAlso research these custom signals:\n${ctx.customSignals}`
      : "";

    const prompt = `Company: ${company.name}
URL: ${company.url}

Research the following focus areas (use the reference list in your system prompt for which signals to look for):
${selectedIds.map((id) => `- ${id}`).join("\n")}${customBlock}

After researching, call submit_signals.`;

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
                      enum: ALL_FOCUS_AREA_IDS,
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
          cache_control: { type: "ephemeral" },
        },
      ],
      messages: [{ role: "user", content: prompt }],
    });

    console.log("[anthropic-usage] web-search", JSON.stringify(response.usage));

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
