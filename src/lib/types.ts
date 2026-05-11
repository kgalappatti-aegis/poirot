export type Severity = "high" | "medium" | "low";

export type FocusAreaId =
  | "soc-cyber"
  | "cloud-infra"
  | "hr-people"
  | "finance-cfo"
  | "devops-eng"
  | "customer-experience"
  | "it-cio"
  | "custom";

export interface FocusPreset {
  id: FocusAreaId;
  label: string;
  description: string;
  signals: string[];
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

export interface BriefData {
  snapshot: Snapshot;
  findings: Finding[];
  sectorInsights: SectorInsight[];
  talkingPoints: string[];
}
