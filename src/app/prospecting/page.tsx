import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { icpProfiles, prospectRuns, prospects } from "@/lib/schema";
import { IcpList } from "@/components/icp-list";
import { NewProspectRunForm } from "@/components/new-prospect-run-form";
import { LocalTime } from "@/components/local-time";

export const dynamic = "force-dynamic";

export default async function ProspectingPage() {
  const [profiles, runs] = await Promise.all([
    db.select().from(icpProfiles).orderBy(desc(icpProfiles.updatedAt)),
    db
      .select({
        id: prospectRuns.id,
        icpSnapshot: prospectRuns.icpSnapshot,
        mode: prospectRuns.mode,
        createdAt: prospectRuns.createdAt,
        prospectCount: sql<number>`(select count(*) from ${prospects} where ${eq(prospects.runId, prospectRuns.id)})`,
      })
      .from(prospectRuns)
      .orderBy(desc(prospectRuns.createdAt))
      .limit(10),
  ]);

  return (
    <div className="space-y-10">
      <section>
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h1 className="mb-1 text-xl font-semibold tracking-tight">Prospecting</h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              Define an ICP, then discover matching companies or score a list against it.
            </p>
          </div>
          <Link
            href="/prospecting/icp/new"
            className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900"
          >
            New ICP
          </Link>
        </div>
        <IcpList profiles={profiles} />
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-neutral-500">
          New prospecting run
        </h2>
        <NewProspectRunForm icps={profiles} />
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-neutral-500">
          Recent runs
        </h2>
        {runs.length === 0 ? (
          <p className="text-sm text-neutral-500">No runs yet.</p>
        ) : (
          <ul className="space-y-2">
            {runs.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/prospecting/runs/${r.id}`}
                  className="block rounded-lg border border-neutral-200 bg-white p-4 hover:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-600"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="font-medium">{r.icpSnapshot.name}</p>
                    <p className="text-xs text-neutral-500">
                      <LocalTime iso={new Date(r.createdAt).toISOString()} />
                    </p>
                  </div>
                  <p className="mt-1 text-xs text-neutral-500">
                    {r.mode === "discover" ? "Discovery" : "Scored list"} ·{" "}
                    {Number(r.prospectCount)} prospect{Number(r.prospectCount) === 1 ? "" : "s"}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
