"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ProspectRunMode } from "@/lib/types";
import { IcpProfileRow } from "@/lib/schema";
import { dedupeCompanies } from "@/lib/prospecting/icp";

const inputClass =
  "w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-500 dark:border-neutral-700 dark:bg-neutral-950";

function parseCompanies(text: string): Array<{ name: string; url?: string }> {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const commaIdx = line.indexOf(",");
      if (commaIdx === -1) return { name: line };
      const name = line.slice(0, commaIdx).trim();
      const url = line.slice(commaIdx + 1).trim();
      return url ? { name, url } : { name };
    })
    .filter((c) => c.name.length > 0);
}

export function NewProspectRunForm({ icps }: { icps: IcpProfileRow[] }) {
  const router = useRouter();
  const [icpId, setIcpId] = useState(icps[0]?.id ?? "");
  const [mode, setMode] = useState<ProspectRunMode>("discover");
  const [companiesText, setCompaniesText] = useState("");
  const [exclusionsInput, setExclusionsInput] = useState("");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const parsed = useMemo(() => {
    const all = parseCompanies(companiesText);
    return { total: all.length, unique: dedupeCompanies(all) };
  }, [companiesText]);

  if (icps.length === 0) {
    return (
      <p className="rounded-lg border border-neutral-200 bg-white p-4 text-sm text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900">
        Create an ICP profile first — prospecting runs need one.
      </p>
    );
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!icpId) {
      setError("Pick an ICP.");
      return;
    }
    if (mode === "score" && parsed.unique.length === 0) {
      setError("Paste at least one company to score.");
      return;
    }
    const exclusions = exclusionsInput
      .split(/[,\n]/)
      .map((s) => s.trim())
      .filter(Boolean);
    startTransition(async () => {
      const res = await fetch("/api/prospect-run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          icpProfileId: icpId,
          mode,
          companies: mode === "score" ? parsed.unique : undefined,
          exclusions: mode === "discover" && exclusions.length > 0 ? exclusions : undefined,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error ?? `Request failed (${res.status})`);
        return;
      }
      const { id } = await res.json();
      router.push(`/prospecting/runs/${id}`);
    });
  };

  const modeButton = (m: ProspectRunMode, label: string) => (
    <button
      type="button"
      onClick={() => setMode(m)}
      className={`rounded-full border px-3 py-1 text-sm transition ${
        mode === m
          ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900"
          : "border-neutral-300 bg-white text-neutral-700 hover:border-neutral-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300"
      }`}
    >
      {label}
    </button>
  );

  return (
    <form
      onSubmit={submit}
      className="space-y-5 rounded-xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium">ICP profile</label>
          <select value={icpId} onChange={(e) => setIcpId(e.target.value)} className={inputClass}>
            {icps.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-2 block text-sm font-medium">Mode</label>
          <div className="flex gap-2">
            {modeButton("discover", "Discover new companies")}
            {modeButton("score", "Score a list")}
          </div>
        </div>
      </div>

      {mode === "score" ? (
        <div>
          <label className="mb-1 block text-sm font-medium">Companies to score</label>
          <textarea
            value={companiesText}
            onChange={(e) => setCompaniesText(e.target.value)}
            rows={5}
            className={inputClass}
            placeholder={"One per line: Name, https://url (URL optional)\nAcme Corp, https://acme.com\nGlobex"}
          />
          <p className="mt-1 text-xs text-neutral-500">
            {parsed.total > 0
              ? `${parsed.unique.length} compan${parsed.unique.length === 1 ? "y" : "ies"}${
                  parsed.total > parsed.unique.length
                    ? `, ${parsed.total - parsed.unique.length} duplicate${
                        parsed.total - parsed.unique.length > 1 ? "s" : ""
                      } removed`
                    : ""
                }${parsed.unique.length > 12 ? " — only the first 12 will be scored" : ""}`
              : "Scores up to 12 companies per run."}
          </p>
        </div>
      ) : (
        <div>
          <label className="mb-1 block text-sm font-medium">
            Exclude from this run{" "}
            <span className="font-normal text-neutral-500">(optional — merged with the ICP&apos;s exclude list)</span>
          </label>
          <input
            value={exclusionsInput}
            onChange={(e) => setExclusionsInput(e.target.value)}
            className={inputClass}
            placeholder="Acme Corp, Globex"
          />
          <p className="mt-1 text-xs text-neutral-500">Comma-separated.</p>
        </div>
      )}

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="flex items-center justify-between">
        <p className="text-xs text-neutral-500">
          {mode === "discover"
            ? "~$0.40 discovery + ~$0.20/company · ~2–4 min"
            : "~$0.20/company · up to 12 in parallel · ~1–2 min"}
        </p>
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-60 dark:bg-neutral-100 dark:text-neutral-900"
        >
          {pending ? "Prospecting…" : "Run prospecting"}
        </button>
      </div>
    </form>
  );
}
