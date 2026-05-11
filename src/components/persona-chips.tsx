"use client";

import { PersonaId } from "@/lib/types";
import { personaPresetList } from "@/lib/persona-presets";

interface Props {
  selected: PersonaId | null;
  onChange: (next: PersonaId | null) => void;
}

const tierLabels: Record<1 | 2 | 3, string> = {
  1: "Executive",
  2: "Senior management",
  3: "Practitioner",
};

export function PersonaChips({ selected, onChange }: Props) {
  const grouped = new Map<1 | 2 | 3, typeof personaPresetList>();
  for (const p of personaPresetList) {
    if (!grouped.has(p.tier)) grouped.set(p.tier, []);
    grouped.get(p.tier)!.push(p);
  }
  const tiers: (1 | 2 | 3)[] = [1, 2, 3];

  return (
    <div className="space-y-3">
      {tiers.map((t) => {
        const list = grouped.get(t) ?? [];
        if (list.length === 0) return null;
        return (
          <div key={t}>
            <p className="mb-1 text-xs uppercase tracking-wider text-neutral-500">
              {tierLabels[t]}
            </p>
            <div className="flex flex-wrap gap-2">
              {list.map((p) => {
                const active = selected === p.id;
                return (
                  <button
                    type="button"
                    key={p.id}
                    onClick={() => onChange(active ? null : p.id)}
                    title={p.description}
                    className={`rounded-full border px-3 py-1 text-sm transition ${
                      active
                        ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900"
                        : "border-neutral-300 bg-white text-neutral-700 hover:border-neutral-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300"
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
      <div>
        <p className="mb-1 text-xs uppercase tracking-wider text-neutral-500">Other</p>
        <button
          type="button"
          onClick={() => onChange(selected === "custom" ? null : "custom")}
          title="Free-text title — Poirot infers what this person cares about"
          className={`rounded-full border px-3 py-1 text-sm transition ${
            selected === "custom"
              ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900"
              : "border-neutral-300 bg-white text-neutral-700 hover:border-neutral-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300"
          }`}
        >
          Custom
        </button>
      </div>
    </div>
  );
}
