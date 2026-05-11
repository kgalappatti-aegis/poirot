import { BriefData, FocusAreaId, Finding, SectorInsight, SectorGap } from "@/lib/types";
import { focusLabel } from "@/lib/focus-presets";
import { SeverityBadge } from "./severity-badge";
import { LocalTime } from "./local-time";

const severityOrder = { high: 0, medium: 1, low: 2 } as const;
const gapStyles: Record<SectorGap, string> = {
  behind: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200",
  parity: "bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300",
  ahead: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-200",
};

function ExternalLinkIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M15 3h6v6" />
      <path d="M10 14L21 3" />
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </svg>
  );
}

function SourceLink({ href, label, title }: { href: string; label?: string; title?: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      title={title ?? href}
      className="inline-flex items-center gap-1 rounded border border-neutral-200 px-1.5 py-0.5 text-neutral-500 hover:border-neutral-400 hover:text-neutral-900 dark:border-neutral-700 dark:hover:border-neutral-500 dark:hover:text-neutral-100"
    >
      <ExternalLinkIcon className="h-3 w-3" />
      {label ? <span className="text-xs">{label}</span> : null}
    </a>
  );
}

function splitSources(raw?: string | null): string[] {
  if (!raw) return [];
  return raw
    .split(/\s*(?:;|\||,(?=\s*https?:))\s*/)
    .map((s) => s.trim())
    .filter((s) => /^https?:\/\//.test(s));
}

export function BriefView({
  briefId,
  companyName,
  companyUrl,
  data,
  createdAt,
  connectorsUsed,
}: {
  briefId: string;
  companyName: string;
  companyUrl: string;
  data: BriefData;
  createdAt: Date;
  connectorsUsed: string[];
}) {
  const grouped = new Map<string, Finding[]>();
  for (const f of data.findings) {
    const key = String(f.focusAreaId);
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push(f);
  }
  for (const arr of grouped.values()) {
    arr.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);
  }

  const insightsByFocus = new Map<string, SectorInsight[]>();
  for (const s of data.sectorInsights ?? []) {
    const key = String(s.focusAreaId);
    if (!insightsByFocus.has(key)) insightsByFocus.set(key, []);
    insightsByFocus.get(key)!.push(s);
  }
  for (const arr of insightsByFocus.values()) {
    arr.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);
  }

  const peers = data.snapshot.peers ?? [];

  return (
    <article className="space-y-10">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight">{companyName}</h1>
          {data.persona ? (
            <p className="text-sm">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-900 px-2.5 py-0.5 text-xs font-medium text-white dark:bg-neutral-100 dark:text-neutral-900">
                For: {data.persona.label}
              </span>
            </p>
          ) : null}
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            <a href={companyUrl} target="_blank" rel="noreferrer" className="underline-offset-2 hover:underline">
              {companyUrl}
            </a>
            {" · "}
            Generated <LocalTime iso={createdAt.toISOString()} />
            {connectorsUsed.length > 0 ? ` · Connectors: ${connectorsUsed.join(", ")}` : ""}
          </p>
        </div>
        <a
          href={`/api/brief/${briefId}/pdf`}
          className="inline-flex items-center gap-2 rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-sm font-medium hover:border-neutral-500 dark:border-neutral-700 dark:bg-neutral-900"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <path d="M7 10l5 5 5-5" />
            <path d="M12 15V3" />
          </svg>
          Download PDF
        </a>
      </header>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-neutral-500">Snapshot</h2>
        <div className="rounded-xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
          <p className="text-base">{data.snapshot.oneLiner}</p>
          <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
            <Field label="Industry" value={data.snapshot.industry} />
            <Field label="Size" value={data.snapshot.sizeEstimate} />
            <Field label="Headquarters" value={data.snapshot.headquarters} />
          </dl>
          {peers.length > 0 ? (
            <div className="mt-4">
              <dt className="text-xs uppercase tracking-wider text-neutral-500">Peers compared</dt>
              <dd className="mt-1 flex flex-wrap gap-1.5">
                {peers.map((p) => (
                  <span
                    key={p}
                    className="rounded-full border border-neutral-300 bg-neutral-50 px-2.5 py-0.5 text-xs text-neutral-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
                  >
                    {p}
                  </span>
                ))}
              </dd>
            </div>
          ) : null}
          {data.snapshot.notable.length > 0 ? (
            <ul className="mt-4 list-inside list-disc space-y-1 text-sm text-neutral-700 dark:text-neutral-300">
              {data.snapshot.notable.map((n, i) => (
                <li key={i}>{n}</li>
              ))}
            </ul>
          ) : null}
        </div>
      </section>

      {data.personaContext ? (
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-neutral-500">
            Persona context{data.persona ? ` — ${data.persona.label}` : ""}
          </h2>
          <div className="rounded-xl border border-neutral-200 bg-white p-5 text-sm leading-relaxed dark:border-neutral-800 dark:bg-neutral-900">
            {data.personaContext}
          </div>
        </section>
      ) : null}

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-neutral-500">Findings</h2>
        <div className="space-y-6">
          {[...grouped.entries()].map(([focusAreaId, findings]) => (
            <div key={focusAreaId}>
              <h3 className="mb-2 text-sm font-medium text-neutral-700 dark:text-neutral-300">
                {focusLabel(focusAreaId as FocusAreaId)}
              </h3>
              <ul className="space-y-2">
                {findings.map((f, i) => (
                  <li
                    key={i}
                    className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900"
                  >
                    <div className="mb-1 flex items-start justify-between gap-3">
                      <p className="font-medium">{f.title}</p>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {splitSources(f.source).map((src, j) => (
                          <SourceLink key={j} href={src} title={src} />
                        ))}
                        <SeverityBadge severity={f.severity} />
                      </div>
                    </div>
                    <p className="text-sm text-neutral-700 dark:text-neutral-300">{f.evidence}</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {grouped.size === 0 ? (
            <p className="text-sm text-neutral-500">No findings.</p>
          ) : null}
        </div>
      </section>

      {insightsByFocus.size > 0 ? (
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-neutral-500">
            Sector patterns
          </h2>
          <div className="space-y-6">
            {[...insightsByFocus.entries()].map(([focusAreaId, insights]) => (
              <div key={focusAreaId}>
                <h3 className="mb-2 text-sm font-medium text-neutral-700 dark:text-neutral-300">
                  {focusLabel(focusAreaId as FocusAreaId)}
                </h3>
                <ul className="space-y-2">
                  {insights.map((s, i) => (
                    <li
                      key={i}
                      className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900"
                    >
                      <div className="mb-1 flex items-start justify-between gap-3">
                        <p className="font-medium">{s.pattern}</p>
                        <div className="flex shrink-0 items-center gap-1.5">
                          {s.sources.map((src, j) => (
                            <SourceLink key={j} href={src} title={src} />
                          ))}
                          <span
                            className={`inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium uppercase tracking-wide ${gapStyles[s.gap]}`}
                          >
                            {s.gap}
                          </span>
                          <SeverityBadge severity={s.severity} />
                        </div>
                      </div>
                      <p className="mt-1 text-xs text-neutral-500">
                        Peers exhibiting: {s.peersExhibiting.join(", ")}
                      </p>
                      <p className="mt-2 text-sm">
                        <span className="font-medium">{companyName}: </span>
                        <span className="text-neutral-700 dark:text-neutral-300">{s.targetStance}</span>
                      </p>
                      <p className="mt-2 text-sm text-neutral-700 dark:text-neutral-300">{s.evidence}</p>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-neutral-500">Demo talking points</h2>
        <ol className="space-y-2">
          {data.talkingPoints.map((p, i) => (
            <li
              key={i}
              className="flex gap-3 rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900"
            >
              <span className="font-semibold text-neutral-400">{i + 1}.</span>
              <span>{p}</span>
            </li>
          ))}
        </ol>
      </section>

      {data.suggestedQuestions && data.suggestedQuestions.length > 0 ? (
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-neutral-500">
            Questions to ask{data.persona ? ` ${data.persona.label}` : ""}
          </h2>
          <ol className="space-y-2">
            {data.suggestedQuestions.map((q, i) => (
              <li
                key={i}
                className="flex gap-3 rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900"
              >
                <span className="font-semibold text-neutral-400">Q{i + 1}.</span>
                <span>{q}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {data.likelyObjections && data.likelyObjections.length > 0 ? (
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-neutral-500">
            Likely objections + handling
          </h2>
          <ul className="space-y-2">
            {data.likelyObjections.map((o, i) => (
              <li
                key={i}
                className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900"
              >
                <p className="font-medium">{o.objection}</p>
                <p className="mt-1 text-sm text-neutral-700 dark:text-neutral-300">
                  <span className="font-medium text-neutral-500">Handling: </span>
                  {o.handling}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </article>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wider text-neutral-500">{label}</dt>
      <dd className="mt-0.5">{value || "—"}</dd>
    </div>
  );
}
