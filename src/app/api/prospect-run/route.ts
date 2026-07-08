import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { icpProfiles } from "@/lib/schema";
import { ProspectRunMode } from "@/lib/types";
import { runProspecting } from "@/lib/prospecting/run";

export const maxDuration = 300;

interface Body {
  icpProfileId?: string;
  mode?: ProspectRunMode;
  companies?: Array<{ name?: string; url?: string }>;
  exclusions?: string[];
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as Body;
  const { icpProfileId, mode, companies, exclusions } = body;

  if (!icpProfileId || (mode !== "discover" && mode !== "score")) {
    return NextResponse.json(
      { error: "icpProfileId and mode ('discover' | 'score') are required" },
      { status: 400 },
    );
  }

  const cleanCompanies = (companies ?? [])
    .map((c) => ({ name: c.name?.trim() ?? "", url: c.url?.trim() ?? "" }))
    .filter((c) => c.name.length > 0);
  if (mode === "score" && cleanCompanies.length === 0) {
    return NextResponse.json(
      { error: "score mode requires at least one company with a name" },
      { status: 400 },
    );
  }

  const [profile] = await db
    .select()
    .from(icpProfiles)
    .where(eq(icpProfiles.id, icpProfileId))
    .limit(1);
  if (!profile) return NextResponse.json({ error: "ICP not found" }, { status: 404 });

  const { runId } = await runProspecting(profile, mode, {
    companies: cleanCompanies,
    exclusions: (exclusions ?? []).map((e) => e.trim()).filter(Boolean),
  });

  return NextResponse.json({ id: runId });
}
