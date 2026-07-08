import Link from "next/link";
import { CriterionMet, IcpPersonaId } from "@/lib/types";
import { ProspectRow } from "@/lib/schema";
import { personaLabel } from "@/lib/persona-presets";
import { TierBadge } from "./tier-badge";

const metStyles: Record<CriterionMet, string> = {
  yes: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  partial: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
  no: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200",
  unknown: "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300",
};

function MetPill({ met }: { met: CriterionMet }) {
  return (
    <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium uppercase tracking-wide ${metStyles[met]}`}>
      {met}
    </span>
  );
}

function SourceLink({ href }: { href: string }) {
  if (!/^https?:\/\//.test(href)) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      title={href}
      className="text-neutral-400 underline-offset-2 hover:text-neutral-700 hover:underline dark:hover:text-neutral-200"
    >
      source
    </a>
  );
}

export function ProspectCard({
  prospect,
  targetPersonas,
}: {
  prospect: ProspectRow;
  targetPersonas: IcpPersonaId[];
}) {
  const { data } = prospect;
  const prepPersonas =
    data.contacts.length > 0 ? [...new Set(data.contacts.map((c) => c.personaId))] : targetPersonas;

  const prefillHref = (personaId: IcpPersonaId) => {
    const params = new URLSearchParams({
      company: prospect.companyName,
      persona: personaId,
      prospectId: prospect.id,
    });
    if (prospect.companyUrl) params.set("url", prospect.companyUrl);
    return `/?${params.toString()}`;
  };

  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-semibold">{prospect.companyName}</h3>
            <TierBadge tier={prospect.tier} />
            {data.webPresence !== "normal" ? (
              <span className="inline-flex items-center rounded bg-neutral-100 px-1.5 py-0.5 text-xs font-medium uppercase tracking-wide text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400">
                {data.webPresence === "none" ? "no web evidence" : "thin evidence"}
              </span>
            ) : null}
          </div>
          {prospect.companyUrl ? (
            <a
              href={prospect.companyUrl}
              target="_blank"
              rel="noreferrer"
              className="text-sm text-neutral-500 underline-offset-2 hover:underline"
            >
              {prospect.companyUrl}
            </a>
          ) : null}
          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
            {data.snapshot.oneLiner}
          </p>
          <p className="mt-0.5 text-xs text-neutral-500">
            {[data.snapshot.industry, data.snapshot.sizeEstimate, data.snapshot.headquarters]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-3xl font-bold tabular-nums">{prospect.score}</p>
          <p className="text-xs uppercase tracking-wider text-neutral-500">fit score</p>
        </div>
      </div>

      {data.criterionAssessments.length > 0 ? (
        <div className="mt-4">
          <p className="mb-1.5 text-xs font-medium uppercase tracking-wider text-neutral-500">
            Criteria
          </p>
          <ul className="space-y-1.5">
            {data.criterionAssessments.map((c, i) => (
              <li key={i} className="flex items-start gap-2 text-sm">
                <MetPill met={c.met} />
                <span className="min-w-0">
                  <span className="font-medium">{c.criterion}</span>
                  <span className="text-neutral-600 dark:text-neutral-400"> — {c.evidence}</span>{" "}
                  {c.source ? <SourceLink href={c.source} /> : null}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {data.triggersFound.length > 0 ? (
        <div className="mt-4">
          <p className="mb-1.5 text-xs font-medium uppercase tracking-wider text-neutral-500">
            Triggers found
          </p>
          <ul className="space-y-1.5">
            {data.triggersFound.map((t, i) => (
              <li key={i} className="text-sm">
                <span className="font-medium">{t.trigger}</span>
                {t.date ? <span className="text-neutral-500"> ({t.date})</span> : null}
                <span className="text-neutral-600 dark:text-neutral-400"> — {t.evidence}</span>{" "}
                {t.source ? <SourceLink href={t.source} /> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {data.disqualifiersHit.length > 0 ? (
        <div className="mt-4">
          <p className="mb-1.5 text-xs font-medium uppercase tracking-wider text-red-600">
            Disqualifiers hit
          </p>
          <ul className="space-y-1.5">
            {data.disqualifiersHit.map((d, i) => (
              <li key={i} className="text-sm text-red-700 dark:text-red-300">
                <span className="font-medium">{d.disqualifier}</span> — {d.evidence}{" "}
                {d.source ? <SourceLink href={d.source} /> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {data.contacts.length > 0 ? (
        <div className="mt-4">
          <p className="mb-1.5 text-xs font-medium uppercase tracking-wider text-neutral-500">
            Likely persona holders
          </p>
          <ul className="space-y-1.5">
            {data.contacts.map((c, i) => (
              <li key={i} className="text-sm">
                <span className="font-medium">{c.name}</span>
                <span className="text-neutral-600 dark:text-neutral-400"> — {c.title}</span>
                <span className="ml-2 rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400">
                  {personaLabel(c.personaId)} · {c.confidence}
                </span>{" "}
                {c.source ? <SourceLink href={c.source} /> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <p className="mt-4 border-t border-neutral-100 pt-3 text-sm text-neutral-600 dark:border-neutral-800 dark:text-neutral-400">
        {data.rationale}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {prospect.briefId ? (
          <Link
            href={`/brief/${prospect.briefId}`}
            className="rounded-md bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900"
          >
            View brief →
          </Link>
        ) : (
          prepPersonas.map((personaId) => (
            <Link
              key={personaId}
              href={prefillHref(personaId)}
              className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-700 hover:border-neutral-500 dark:border-neutral-700 dark:text-neutral-300 dark:hover:border-neutral-500"
            >
              Prep brief · {personaLabel(personaId)}
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
