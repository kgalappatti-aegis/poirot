import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { briefs } from "@/lib/schema";
import { FocusAreaId } from "@/lib/types";
import { runConnectors } from "@/lib/orchestrator";
import { synthesizeBrief } from "@/lib/synthesize";

export const maxDuration = 300;

interface Body {
  companyName?: string;
  companyUrl?: string;
  focusAreaIds?: FocusAreaId[];
  customSignals?: string;
  peers?: string[];
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as Body;
  const { companyName, companyUrl, focusAreaIds, customSignals, peers } = body;

  if (!companyName?.trim() || !companyUrl?.trim() || !focusAreaIds || focusAreaIds.length === 0) {
    return NextResponse.json(
      { error: "companyName, companyUrl, and focusAreaIds are required" },
      { status: 400 },
    );
  }

  const company = { name: companyName.trim(), url: companyUrl.trim() };

  const { rawSignals, connectorsUsed, peers: resolvedPeers } = await runConnectors(
    company,
    focusAreaIds,
    customSignals,
    peers,
  );
  const data = await synthesizeBrief(company, focusAreaIds, rawSignals, resolvedPeers);

  const [row] = await db
    .insert(briefs)
    .values({
      companyName: company.name,
      companyUrl: company.url,
      focusAreaIds,
      customSignals: customSignals ?? null,
      rawSignals,
      data,
      connectorsUsed,
    })
    .returning({ id: briefs.id });

  return NextResponse.json({ id: row.id });
}
