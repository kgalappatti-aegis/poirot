import { desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { prospectRuns, prospects } from "@/lib/schema";
import { ProspectCard } from "@/components/prospect-card";
import { LocalTime } from "@/components/local-time";

export const dynamic = "force-dynamic";

export default async function ProspectRunPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [run] = await db.select().from(prospectRuns).where(eq(prospectRuns.id, id)).limit(1);
  if (!run) notFound();

  const rows = await db
    .select()
    .from(prospects)
    .where(eq(prospects.runId, run.id))
    .orderBy(desc(prospects.score));

  const discoveredCount = run.discoveredCandidates?.length ?? 0;
  const overflow = run.mode === "discover" && discoveredCount > rows.length + run.errors.length;

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="text-xl font-semibold tracking-tight">{run.icpSnapshot.name}</h1>
          <span className="text-sm text-neutral-500">
            {run.mode === "discover" ? "Discovery run" : "Scored list"} ·{" "}
            <LocalTime iso={new Date(run.createdAt).toISOString()} />
          </span>
        </div>
        {run.icpProfileId === null ? (
          <p className="mt-1 text-xs text-neutral-500">
            The ICP profile has since been deleted — showing the snapshot taken at run time.
          </p>
        ) : null}
        {overflow ? (
          <p className="mt-1 text-xs text-neutral-500">
            Discovery found {discoveredCount} candidates; the top {rows.length + run.errors.length}{" "}
            were scored.
          </p>
        ) : null}
        {run.errors.length > 0 ? (
          <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
            {run.errors.length} compan{run.errors.length === 1 ? "y" : "ies"} could not be scored:{" "}
            {run.errors.map((e) => e.companyName).join(", ")}
          </p>
        ) : null}
      </div>

      {rows.length === 0 ? (
        <p className="rounded-lg border border-neutral-200 bg-white p-4 text-sm text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900">
          No matching companies found. Try loosening the criteria, removing a disqualifier, or
          adding trigger signals with broader reach.
        </p>
      ) : (
        <div className="space-y-4">
          {rows.map((p) => (
            <ProspectCard key={p.id} prospect={p} targetPersonas={run.icpSnapshot.targetPersonas} />
          ))}
        </div>
      )}
    </div>
  );
}
