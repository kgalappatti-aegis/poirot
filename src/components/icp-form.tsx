"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { IcpPersonaId } from "@/lib/types";
import { IcpProfileRow } from "@/lib/schema";
import { PersonaMultiChips } from "./persona-multi-chips";

const inputClass =
  "w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-500 dark:border-neutral-700 dark:bg-neutral-950";

const splitCommas = (s: string) =>
  s
    .split(/[,\n]/)
    .map((p) => p.trim())
    .filter(Boolean);

const splitLines = (s: string) =>
  s
    .split("\n")
    .map((p) => p.trim())
    .filter(Boolean);

export function IcpForm({ initial }: { initial?: IcpProfileRow }) {
  const router = useRouter();
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [industries, setIndustries] = useState(initial?.criteria.industries.join(", ") ?? "");
  const [geographies, setGeographies] = useState(initial?.criteria.geographies.join(", ") ?? "");
  const [techStackHints, setTechStackHints] = useState(
    initial?.criteria.techStackHints.join(", ") ?? "",
  );
  const [employeeMin, setEmployeeMin] = useState(
    initial?.criteria.employeeRange.min?.toString() ?? "",
  );
  const [employeeMax, setEmployeeMax] = useState(
    initial?.criteria.employeeRange.max?.toString() ?? "",
  );
  const [revenueBand, setRevenueBand] = useState(initial?.criteria.revenueBand ?? "");
  const [triggerSignals, setTriggerSignals] = useState(initial?.triggerSignals.join("\n") ?? "");
  const [disqualifiers, setDisqualifiers] = useState(initial?.disqualifiers.join("\n") ?? "");
  const [excludeCompanies, setExcludeCompanies] = useState(
    initial?.excludeCompanies.join("\n") ?? "",
  );
  const [personas, setPersonas] = useState<IcpPersonaId[]>(initial?.targetPersonas ?? []);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError("Give the ICP a name.");
      return;
    }
    if (personas.length === 0) {
      setError("Pick at least one target persona.");
      return;
    }
    startTransition(async () => {
      const res = await fetch(initial ? `/api/icp/${initial.id}` : "/api/icp", {
        method: initial ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || undefined,
          criteria: {
            industries: splitCommas(industries),
            employeeRange: {
              min: employeeMin ? Number(employeeMin) : undefined,
              max: employeeMax ? Number(employeeMax) : undefined,
            },
            geographies: splitCommas(geographies),
            revenueBand: revenueBand.trim() || undefined,
            techStackHints: splitCommas(techStackHints),
          },
          triggerSignals: splitLines(triggerSignals),
          disqualifiers: splitLines(disqualifiers),
          targetPersonas: personas,
          excludeCompanies: splitLines(excludeCompanies),
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error ?? `Request failed (${res.status})`);
        return;
      }
      router.push("/prospecting");
      router.refresh();
    });
  };

  return (
    <form
      onSubmit={submit}
      className="space-y-5 rounded-xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium">ICP name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
            placeholder="e.g. Mid-market regional banks"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">
            Description <span className="font-normal text-neutral-500">(optional)</span>
          </label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={inputClass}
            placeholder="What this ICP is for"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium">Industries</label>
          <input
            value={industries}
            onChange={(e) => setIndustries(e.target.value)}
            className={inputClass}
            placeholder="regional banking, credit unions"
          />
          <p className="mt-1 text-xs text-neutral-500">Comma-separated.</p>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Geographies</label>
          <input
            value={geographies}
            onChange={(e) => setGeographies(e.target.value)}
            className={inputClass}
            placeholder="US, Canada"
          />
          <p className="mt-1 text-xs text-neutral-500">Comma-separated.</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-sm font-medium">Employees (min)</label>
          <input
            type="number"
            min={0}
            value={employeeMin}
            onChange={(e) => setEmployeeMin(e.target.value)}
            className={inputClass}
            placeholder="500"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Employees (max)</label>
          <input
            type="number"
            min={0}
            value={employeeMax}
            onChange={(e) => setEmployeeMax(e.target.value)}
            className={inputClass}
            placeholder="5000"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">
            Revenue band <span className="font-normal text-neutral-500">(optional)</span>
          </label>
          <input
            value={revenueBand}
            onChange={(e) => setRevenueBand(e.target.value)}
            className={inputClass}
            placeholder="$100M–$1B"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">
          Tech stack hints <span className="font-normal text-neutral-500">(optional)</span>
        </label>
        <input
          value={techStackHints}
          onChange={(e) => setTechStackHints(e.target.value)}
          className={inputClass}
          placeholder="Snowflake, Databricks, Splunk"
        />
        <p className="mt-1 text-xs text-neutral-500">
          Comma-separated. Used for job-posting and tech-adoption searches.
        </p>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Trigger signals</label>
        <textarea
          value={triggerSignals}
          onChange={(e) => setTriggerSignals(e.target.value)}
          rows={3}
          className={inputClass}
          placeholder={"recent breach disclosure\nhiring AI governance roles\nnew CISO in the last 6 months"}
        />
        <p className="mt-1 text-xs text-neutral-500">
          One per line. Recent events that make a company a hot prospect.
        </p>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">
          Disqualifiers <span className="font-normal text-neutral-500">(optional)</span>
        </label>
        <textarea
          value={disqualifiers}
          onChange={(e) => setDisqualifiers(e.target.value)}
          rows={2}
          className={inputClass}
          placeholder={"already a customer\nactive vendor contract with a direct competitor"}
        />
        <p className="mt-1 text-xs text-neutral-500">
          One per line. Any confirmed hit marks the prospect weak.
        </p>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">
          Always exclude <span className="font-normal text-neutral-500">(optional)</span>
        </label>
        <textarea
          value={excludeCompanies}
          onChange={(e) => setExcludeCompanies(e.target.value)}
          rows={2}
          className={inputClass}
          placeholder={"Acme Corp\nGlobex"}
        />
        <p className="mt-1 text-xs text-neutral-500">
          One company per line. Never surfaced by discovery runs.
        </p>
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium">Target personas</label>
        <PersonaMultiChips selected={personas} onChange={setPersonas} />
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-60 dark:bg-neutral-100 dark:text-neutral-900"
        >
          {pending ? "Saving…" : initial ? "Save changes" : "Create ICP"}
        </button>
      </div>
    </form>
  );
}
