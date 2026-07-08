import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { icpProfiles } from "@/lib/schema";
import { IcpForm } from "@/components/icp-form";

export const dynamic = "force-dynamic";

export default async function EditIcpPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [row] = await db.select().from(icpProfiles).where(eq(icpProfiles.id, id)).limit(1);
  if (!row) notFound();

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-semibold tracking-tight">Edit ICP profile</h1>
      <IcpForm initial={row} />
    </div>
  );
}
