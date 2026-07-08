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

export type IcpPersonaId = Exclude<PersonaId, "custom">;

export interface IcpCriteria {
  industries: string[];
  employeeRange: { min?: number; max?: number };
  geographies: string[];
  revenueBand?: string;
  techStackHints: string[];
}

export interface IcpSnapshot {
  name: string;
  criteria: IcpCriteria;
  triggerSignals: string[];
  disqualifiers: string[];
  targetPersonas: IcpPersonaId[];
}

export type ProspectTier = "strong" | "moderate" | "weak";
export type CriterionMet = "yes" | "partial" | "no" | "unknown";
export type WebPresence = "normal" | "thin" | "none";

export interface CriterionAssessment {
  criterion: string;
  met: CriterionMet;
  evidence: string;
  source?: string;
}

export interface TriggerHit {
  trigger: string;
  evidence: string;
  source?: string;
  date?: string;
}

export interface DisqualifierHit {
  disqualifier: string;
  evidence: string;
  source?: string;
}

export interface ProspectContact {
  personaId: IcpPersonaId;
  name: string;
  title: string;
  evidence: string;
  source?: string;
  confidence: "high" | "medium" | "low";
}

export interface ProspectData {
  snapshot: { oneLiner: string; industry: string; sizeEstimate: string; headquarters: string };
  criterionAssessments: CriterionAssessment[];
  triggersFound: TriggerHit[];
  disqualifiersHit: DisqualifierHit[];
  contacts: ProspectContact[];
  rationale: string;
  webPresence: WebPresence;
}

export interface DiscoveredCandidate {
  name: string;
  url?: string;
  whyMatch: string;
}

export type ProspectRunMode = "discover" | "score";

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
