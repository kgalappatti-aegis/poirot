import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { icpProfiles } from "@/lib/schema";
import { IcpBody, validateIcpBody } from "@/lib/prospecting/icp-validate";

export async function POST(req: NextRequest) {
  const body = (await req.json()) as IcpBody;
  const result = validateIcpBody(body);
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: 400 });

  const [row] = await db.insert(icpProfiles).values(result.values).returning({ id: icpProfiles.id });
  return NextResponse.json({ id: row.id });
}
