import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { icpProfiles } from "@/lib/schema";
import { IcpBody, validateIcpBody } from "@/lib/prospecting/icp-validate";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = (await req.json()) as IcpBody;
  const result = validateIcpBody(body);
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: 400 });

  const [row] = await db
    .update(icpProfiles)
    .set({ ...result.values, updatedAt: new Date() })
    .where(eq(icpProfiles.id, id))
    .returning({ id: icpProfiles.id });
  if (!row) return NextResponse.json({ error: "ICP not found" }, { status: 404 });
  return NextResponse.json({ id: row.id });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [row] = await db
    .delete(icpProfiles)
    .where(eq(icpProfiles.id, id))
    .returning({ id: icpProfiles.id });
  if (!row) return NextResponse.json({ error: "ICP not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
