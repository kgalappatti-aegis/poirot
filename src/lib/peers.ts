import Anthropic from "@anthropic-ai/sdk";
import { CompanyInput } from "./types";

const client = new Anthropic();

export async function suggestPeers(company: CompanyInput): Promise<string[]> {
  const response = await client.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 500,
    tools: [
      {
        name: "submit_peers",
        description: "Submit a list of peer companies",
        input_schema: {
          type: "object",
          properties: {
            peers: {
              type: "array",
              items: { type: "string" },
              minItems: 3,
              maxItems: 5,
            },
          },
          required: ["peers"],
        },
      },
    ],
    messages: [
      {
        role: "user",
        content: `Suggest 3-5 direct competitors or close peers of "${company.name}" (${company.url}). They should be similar in industry, size class, and customer base — not aspirational. Return just company names. Call submit_peers with the list.`,
      },
    ],
  });

  const toolUse = response.content.find(
    (c): c is Anthropic.ToolUseBlock => c.type === "tool_use" && c.name === "submit_peers",
  );
  if (!toolUse) return [];
  return (toolUse.input as { peers: string[] }).peers;
}
