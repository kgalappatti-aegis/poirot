import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { briefs } from "@/lib/schema";
import { BriefView } from "@/components/brief-view";

export const dynamic = "force-dynamic";

export default async function BriefPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [row] = await db.select().from(briefs).where(eq(briefs.id, id)).limit(1);
  if (!row) notFound();

  return (
    <BriefView
      briefId={row.id}
      companyName={row.companyName}
      companyUrl={row.companyUrl}
      data={row.data}
      createdAt={new Date(row.createdAt)}
      connectorsUsed={row.connectorsUsed}
    />
  );
}
