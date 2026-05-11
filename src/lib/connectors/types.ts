import { CompanyInput, FocusAreaId, RawSignal } from "../types";

export interface ConnectorContext {
  customSignals?: string;
  peers?: string[];
}

export interface Connector {
  id: string;
  label: string;
  description: string;
  authMode: "none" | "api-key";
  requiredEnvVars: string[];
  servesFocusAreas: FocusAreaId[] | "all";
  isConfigured(): boolean;
  fetch(
    company: CompanyInput,
    focusAreaIds: FocusAreaId[],
    ctx: ConnectorContext,
  ): Promise<RawSignal[]>;
}
