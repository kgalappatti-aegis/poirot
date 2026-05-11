import { focusPresetList } from "./focus-presets";

export const ALL_FOCUS_AREA_IDS = [
  "soc-cyber",
  "data-protection",
  "cloud-infra",
  "hr-people",
  "finance-cfo",
  "devops-eng",
  "customer-experience",
  "it-cio",
  "enterprise-ai",
  "general",
] as const;

export const FOCUS_PRESETS_REFERENCE = focusPresetList
  .map(
    (p) =>
      `**${p.label}** (id: \`${p.id}\`) — ${p.description}\n${p.signals
        .map((s) => `  - ${s}`)
        .join("\n")}`,
  )
  .join("\n\n");
