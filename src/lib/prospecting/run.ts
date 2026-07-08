import { db } from "../db";
import { IcpProfileRow, prospectRuns, prospects } from "../schema";
import {
  CompanyInput,
  DiscoveredCandidate,
  ProspectContact,
  ProspectRunMode,
} from "../types";
import { findApolloContacts } from "./apollo";
import { discoverCandidates } from "./discover";
import { dedupeCompanies, snapshotFromProfile } from "./icp";
import { scoreProspect, ScoredProspect } from "./score";

const MAX_SCORED = 12;

/** Apollo contacts take precedence; web-search contacts fill in unmatched names. */
function mergeContacts(
  apollo: ProspectContact[],
  webSearch: ProspectContact[],
): ProspectContact[] {
  const seen = new Set(apollo.map((c) => c.name.toLowerCase().trim()));
  return [...apollo, ...webSearch.filter((c) => !seen.has(c.name.toLowerCase().trim()))];
}

export interface RunOptions {
  companies?: CompanyInput[];
  exclusions?: string[];
}

export async function runProspecting(
  profile: IcpProfileRow,
  mode: ProspectRunMode,
  opts: RunOptions,
): Promise<{ runId: string }> {
  const snapshot = snapshotFromProfile(profile);
  const errors: Array<{ companyName: string; message: string }> = [];

  let discovered: DiscoveredCandidate[] | null = null;
  let targets: CompanyInput[];

  if (mode === "discover") {
    const exclusions = [...new Set([...(profile.excludeCompanies ?? []), ...(opts.exclusions ?? [])])];
    try {
      discovered = await discoverCandidates(snapshot, exclusions);
    } catch (e) {
      errors.push({
        companyName: "(discovery)",
        message: e instanceof Error ? e.message : String(e),
      });
      discovered = [];
    }
    targets = discovered.slice(0, MAX_SCORED).map((c) => ({ name: c.name, url: c.url ?? "" }));
  } else {
    targets = dedupeCompanies(opts.companies ?? []).slice(0, MAX_SCORED);
  }

  const scored = await Promise.all(
    targets.map(async (company): Promise<{ company: CompanyInput; result: ScoredProspect } | null> => {
      try {
        // Apollo (verified directory) and web-search scoring run concurrently;
        // findApolloContacts returns [] on any failure, so it never sinks the run.
        const [result, apolloContacts] = await Promise.all([
          scoreProspect(company, snapshot),
          findApolloContacts(company, snapshot.targetPersonas),
        ]);
        result.data.contacts = mergeContacts(apolloContacts, result.data.contacts);
        return { company, result };
      } catch (e) {
        errors.push({
          companyName: company.name,
          message: e instanceof Error ? e.message : String(e),
        });
        return null;
      }
    }),
  );

  const successful = scored
    .filter((s): s is { company: CompanyInput; result: ScoredProspect } => s !== null)
    .sort((a, b) => b.result.score - a.result.score);

  const [run] = await db
    .insert(prospectRuns)
    .values({
      icpProfileId: profile.id,
      icpSnapshot: snapshot,
      mode,
      inputCompanies: mode === "score" ? (opts.companies ?? []) : null,
      exclusions: mode === "discover" ? (opts.exclusions ?? []) : null,
      discoveredCandidates: discovered,
      errors,
    })
    .returning({ id: prospectRuns.id });

  if (successful.length > 0) {
    await db.insert(prospects).values(
      successful.map(({ company, result }) => ({
        runId: run.id,
        icpProfileId: profile.id,
        companyName: company.name,
        companyUrl: company.url || null,
        score: result.score,
        tier: result.tier,
        data: result.data,
      })),
    );
  }

  return { runId: run.id };
}
