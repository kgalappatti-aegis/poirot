import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { renderToBuffer } from "@react-pdf/renderer";
import { db } from "@/lib/db";
import { briefs } from "@/lib/schema";
import { BriefDocument } from "@/lib/brief-pdf";

export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [row] = await db.select().from(briefs).where(eq(briefs.id, id)).limit(1);
  if (!row) return NextResponse.json({ error: "not found" }, { status: 404 });

  const buffer = await renderToBuffer(
    BriefDocument({
      companyName: row.companyName,
      companyUrl: row.companyUrl,
      data: row.data,
      createdAt: new Date(row.createdAt),
      connectorsUsed: row.connectorsUsed,
    }),
  );

  const filename = `${row.companyName.replace(/[^a-z0-9-]+/gi, "-").toLowerCase()}-brief.pdf`;

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
