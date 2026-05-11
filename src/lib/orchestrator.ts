import { CompanyInput, FocusAreaId, RawSignal } from "./types";
import { connectorsForRun } from "./connectors";
import { suggestPeers } from "./peers";

export interface OrchestratorResult {
  rawSignals: RawSignal[];
  connectorsUsed: string[];
  peers: string[];
  peersSource: "user" | "auto-suggested" | "none";
  errors: Array<{ connectorId: string; message: string }>;
}

export async function runConnectors(
  company: CompanyInput,
  focusAreaIds: FocusAreaId[],
  customSignals?: string,
  providedPeers?: string[],
  includeSectorPeers: boolean = true,
): Promise<OrchestratorResult> {
  let peers = providedPeers?.filter((p) => p.trim().length > 0) ?? [];
  let peersSource: OrchestratorResult["peersSource"] = peers.length > 0 ? "user" : "none";
  if (includeSectorPeers && peers.length === 0) {
    try {
      peers = await suggestPeers(company);
      if (peers.length > 0) peersSource = "auto-suggested";
    } catch {
      peers = [];
    }
  }

  const selected = connectorsForRun(focusAreaIds).filter(
    (c) => includeSectorPeers || c.id !== "sector-peers",
  );
  const errors: OrchestratorResult["errors"] = [];

  const results = await Promise.all(
    selected.map(async (c) => {
      try {
        const signals = await c.fetch(company, focusAreaIds, { customSignals, peers });
        return { id: c.id, signals };
      } catch (e) {
        errors.push({ connectorId: c.id, message: e instanceof Error ? e.message : String(e) });
        return { id: c.id, signals: [] as RawSignal[] };
      }
    }),
  );

  return {
    rawSignals: results.flatMap((r) => r.signals),
    connectorsUsed: results.filter((r) => r.signals.length > 0).map((r) => r.id),
    peers,
    peersSource,
    errors,
  };
}
