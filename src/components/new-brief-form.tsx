"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FocusAreaId, PersonaId } from "@/lib/types";
import { defaultFocusAreasForPersona } from "@/lib/persona-presets";
import { FocusChips } from "./focus-chips";
import { PersonaChips } from "./persona-chips";

export interface BriefFormInitial {
  companyName?: string;
  companyUrl?: string;
  persona?: PersonaId;
  prospectId?: string;
}

export function NewBriefForm({ initial }: { initial?: BriefFormInitial }) {
  const router = useRouter();
  const [name, setName] = useState(initial?.companyName ?? "");
  const [url, setUrl] = useState(initial?.companyUrl ?? "");
  const [selected, setSelected] = useState<FocusAreaId[]>(
    initial?.persona ? defaultFocusAreasForPersona(initial.persona) : [],
  );
  const [focusManuallyEdited, setFocusManuallyEdited] = useState(false);
  const [customSignals, setCustomSignals] = useState("");
  const [peersInput, setPeersInput] = useState("");
  const [includeSectorPeers, setIncludeSectorPeers] = useState(true);
  const [persona, setPersona] = useState<PersonaId | null>(initial?.persona ?? null);
  const [personaCustom, setPersonaCustom] = useState("");
  const [includeQuestions, setIncludeQuestions] = useState(true);
  const [includeObjections, setIncludeObjections] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const showCustomFocus = selected.includes("custom");
  const showCustomPersona = persona === "custom";

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !url.trim() || selected.length === 0) {
      setError("Company, URL, and at least one focus area are required.");
      return;
    }
    if (!persona) {
      setError("Pick a persona — who is the brief for?");
      return;
    }
    if (persona === "custom" && !personaCustom.trim()) {
      setError("Enter the custom persona's title.");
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
          customSignals: showCustomFocus ? customSignals.trim() : undefined,
          peers: peers.length > 0 ? peers : undefined,
          includeSectorPeers,
          persona: {
            id: persona,
            customTitle: persona === "custom" ? personaCustom.trim() : undefined,
          },
          includeQuestions,
          includeObjections,
          prospectId: initial?.prospectId,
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
        <label className="mb-2 block text-sm font-medium">Persona (who is this brief for?)</label>
        <PersonaChips
          selected={persona}
          onChange={(next) => {
            setPersona(next);
            if (next && !focusManuallyEdited) {
              const defaults = defaultFocusAreasForPersona(next);
              if (defaults.length > 0) setSelected(defaults);
            }
          }}
        />
      </div>

      {showCustomPersona ? (
        <div>
          <label className="mb-1 block text-sm font-medium">Custom persona title</label>
          <input
            value={personaCustom}
            onChange={(e) => setPersonaCustom(e.target.value)}
            className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-500 dark:border-neutral-700 dark:bg-neutral-950"
            placeholder="e.g. Head of AI Governance"
          />
        </div>
      ) : null}

      <div>
        <label className="mb-2 block text-sm font-medium">
          Focus areas
          {persona && !focusManuallyEdited ? (
            <span className="ml-2 text-xs font-normal text-neutral-500">
              (defaults for this persona — edit freely)
            </span>
          ) : null}
        </label>
        <FocusChips
          selected={selected}
          onChange={(next) => {
            setSelected(next);
            setFocusManuallyEdited(true);
          }}
        />
      </div>

      <div className="space-y-2 rounded-md border border-neutral-200 bg-neutral-50 p-3 dark:border-neutral-800 dark:bg-neutral-950">
        <p className="text-xs font-medium uppercase tracking-wider text-neutral-500">
          Optional sections
        </p>
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            checked={includeSectorPeers}
            onChange={(e) => setIncludeSectorPeers(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-neutral-300 dark:border-neutral-700"
          />
          <span>
            <span className="font-medium">Sector peer analysis</span>
            <span className="ml-2 text-xs text-neutral-500">~$0.55 · ~60s</span>
          </span>
        </label>
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            checked={includeQuestions}
            onChange={(e) => setIncludeQuestions(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-neutral-300 dark:border-neutral-700"
          />
          <span>
            <span className="font-medium">Suggested questions to ask</span>
            <span className="ml-2 text-xs text-neutral-500">cheap · adds to synthesis</span>
          </span>
        </label>
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            checked={includeObjections}
            onChange={(e) => setIncludeObjections(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-neutral-300 dark:border-neutral-700"
          />
          <span>
            <span className="font-medium">Likely objections + handling</span>
            <span className="ml-2 text-xs text-neutral-500">~$0.10 · ~20s</span>
          </span>
        </label>
      </div>

      {includeSectorPeers ? (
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
      ) : null}

      {showCustomFocus ? (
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
        <p className="text-xs text-neutral-500">Generation takes ~1–3 minutes depending on connectors and options.</p>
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
