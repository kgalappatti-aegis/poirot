export type Severity = "high" | "medium" | "low";

export type FocusAreaId =
  | "soc-cyber"
  | "data-protection"
  | "cloud-infra"
  | "hr-people"
  | "finance-cfo"
  | "devops-eng"
  | "customer-experience"
  | "it-cio"
  | "enterprise-ai"
  | "custom";

export interface FocusPreset {
  id: FocusAreaId;
  label: string;
  description: string;
  signals: string[];
}

export type PersonaId =
  | "ciso"
  | "cto"
  | "cdo"
  | "vp-security"
  | "vp-engineering"
  | "vp-data"
  | "director-ai"
  | "data-architect"
  | "solutions-architect"
  | "security-analyst"
  | "data-engineer"
  | "platform-engineer"
  | "custom";

export interface PersonaPreset {
  id: PersonaId;
  label: string;
  tier: 1 | 2 | 3;
  description: string;
  guide: string;
  defaultFocusAreas: FocusAreaId[];
}

export interface PersonaSelection {
  id: PersonaId;
  customTitle?: string;
}

export interface CompanyInput {
  name: string;
  url: string;
}

export type SignalKind = "target" | "peer-pattern";

export interface RawSignal {
  connectorId: string;
  focusAreaId: FocusAreaId | "general";
  kind?: SignalKind;
  title: string;
  summary: string;
  source?: string;
  date?: string;
  peer?: string;
  raw?: unknown;
}

export interface Finding {
  focusAreaId: FocusAreaId | "general";
  title: string;
  severity: Severity;
  evidence: string;
  source?: string;
  date?: string;
}

export type SectorGap = "behind" | "ahead" | "parity";

export interface SectorInsight {
  focusAreaId: FocusAreaId | "general";
  pattern: string;
  peersExhibiting: string[];
  targetStance: string;
  gap: SectorGap;
  severity: Severity;
  evidence: string;
  sources: string[];
}

export interface Snapshot {
  oneLiner: string;
  industry: string;
  sizeEstimate: string;
  headquarters: string;
  notable: string[];
  peers: string[];
}

export interface LikelyObjection {
  objection: string;
  handling: string;
}

export interface BriefData {
  snapshot: Snapshot;
  findings: Finding[];
  sectorInsights: SectorInsight[];
  talkingPoints: string[];
  persona?: {
    id: PersonaId;
    label: string;
    customTitle?: string;
  };
  personaContext?: string;
  suggestedQuestions?: string[];
  likelyObjections?: LikelyObjection[];
}
