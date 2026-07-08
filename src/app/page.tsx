import Link from "next/link";
import { desc } from "drizzle-orm";
import { db } from "@/lib/db";
import { briefs } from "@/lib/schema";
import { focusLabel } from "@/lib/focus-presets";
import { personaPresets } from "@/lib/persona-presets";
import { PersonaId } from "@/lib/types";
import { NewBriefForm } from "@/components/new-brief-form";
import { LocalTime } from "@/components/local-time";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const recent = await db.select().from(briefs).orderBy(desc(briefs.createdAt)).limit(10);

  const sp = await searchParams;
  const single = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
  const personaParam = single(sp.persona);
  const initial = {
    companyName: single(sp.company),
    companyUrl: single(sp.url),
    persona: personaParam && personaParam in personaPresets ? (personaParam as PersonaId) : undefined,
    prospectId: single(sp.prospectId),
  };
  const hasPrefill = Object.values(initial).some((v) => v !== undefined);

  return (
    <div className="space-y-10">
      <section>
        <h1 className="mb-1 text-xl font-semibold tracking-tight">New demo brief</h1>
        <p className="mb-5 text-sm text-neutral-600 dark:text-neutral-400">
          Enter a company, pick focus areas, get a severity-rated brief.
        </p>
        <NewBriefForm initial={hasPrefill ? initial : undefined} />
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-neutral-500">Recent briefs</h2>
        {recent.length === 0 ? (
          <p className="text-sm text-neutral-500">No briefs yet.</p>
        ) : (
          <ul className="space-y-2">
            {recent.map((b) => (
              <li key={b.id}>
                <Link
                  href={`/brief/${b.id}`}
                  className="block rounded-lg border border-neutral-200 bg-white p-4 hover:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-600"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="font-medium">{b.companyName}</p>
                    <p className="text-xs text-neutral-500"><LocalTime iso={new Date(b.createdAt).toISOString()} /></p>
                  </div>
                  <p className="mt-1 text-xs text-neutral-500">
                    {b.focusAreaIds.map(focusLabel).join(" · ")}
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
