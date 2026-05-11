"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FocusAreaId } from "@/lib/types";
import { FocusChips } from "./focus-chips";

export function NewBriefForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [selected, setSelected] = useState<FocusAreaId[]>([]);
  const [customSignals, setCustomSignals] = useState("");
  const [peersInput, setPeersInput] = useState("");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const showCustom = selected.includes("custom");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !url.trim() || selected.length === 0) {
      setError("Company, URL, and at least one focus area are required.");
      return;
    }
    const peers = peersInput
      .split(/[,\n]/)
      .map((p) => p.trim())
      .filter(Boolean);
    startTransition(async () => {
      const res = await fetch("/api/brief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: name.trim(),
          companyUrl: url.trim(),
          focusAreaIds: selected,
          customSignals: showCustom ? customSignals.trim() : undefined,
          peers: peers.length > 0 ? peers : undefined,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error ?? `Request failed (${res.status})`);
        return;
      }
      const { id } = await res.json();
      router.push(`/brief/${id}`);
    });
  };

  return (
    <form onSubmit={submit} className="space-y-5 rounded-xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium">Company name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-500 dark:border-neutral-700 dark:bg-neutral-950"
            placeholder="Acme Corp"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Website URL</label>
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-500 dark:border-neutral-700 dark:bg-neutral-950"
            placeholder="https://acme.com"
          />
        </div>
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium">Focus areas</label>
        <FocusChips selected={selected} onChange={setSelected} />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">
          Peers <span className="font-normal text-neutral-500">(optional — leave blank to auto-suggest)</span>
        </label>
        <input
          value={peersInput}
          onChange={(e) => setPeersInput(e.target.value)}
          className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-500 dark:border-neutral-700 dark:bg-neutral-950"
          placeholder="Verizon, AT&T, Comcast"
        />
        <p className="mt-1 text-xs text-neutral-500">
          Comma-separated. Used for sector pattern comparison.
        </p>
      </div>

      {showCustom ? (
        <div>
          <label className="mb-1 block text-sm font-medium">Custom signals</label>
          <textarea
            value={customSignals}
            onChange={(e) => setCustomSignals(e.target.value)}
            rows={3}
            className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-500 dark:border-neutral-700 dark:bg-neutral-950"
            placeholder="e.g. SOC team size, MDR vendor in use, recent CISO hire"
          />
        </div>
      ) : null}

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="flex items-center justify-between">
        <p className="text-xs text-neutral-500">Generation takes ~2–4 minutes depending on connectors.</p>
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-60 dark:bg-neutral-100 dark:text-neutral-900"
        >
          {pending ? "Researching…" : "Generate brief"}
        </button>
      </div>
    </form>
  );
}
