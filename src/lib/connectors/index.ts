import { Connector } from "./types";
import { webSearchConnector } from "./web-search";
import { edgarConnector } from "./edgar";
import { crunchbaseConnector } from "./crunchbase";
import { hibpConnector } from "./hibp";
import { sectorPeersConnector } from "./sector-peers";
import { securityScorecardConnector } from "./security-scorecard";
import { shodanConnector } from "./shodan";
import { githubConnector } from "./github";
import { FocusAreaId } from "../types";

export const connectors: Connector[] = [
  webSearchConnector,
  sectorPeersConnector,
  edgarConnector,
  securityScorecardConnector,
  shodanConnector,
  githubConnector,
  crunchbaseConnector,
  hibpConnector,
];

export function connectorsForRun(focusAreaIds: FocusAreaId[]): Connector[] {
  return connectors.filter((c) => {
    if (!c.isConfigured()) return false;
    if (c.servesFocusAreas === "all") return true;
    return focusAreaIds.some((id) => c.servesFocusAreas.includes(id));
  });
}
