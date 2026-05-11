"use client";

import { FocusAreaId } from "@/lib/types";
import { focusPresetList } from "@/lib/focus-presets";

interface Props {
  selected: FocusAreaId[];
  onChange: (next: FocusAreaId[]) => void;
}

export function FocusChips({ selected, onChange }: Props) {
  const toggle = (id: FocusAreaId) => {
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  };

  const all: { id: FocusAreaId; label: string; description?: string }[] = [
    ...focusPresetList.map((p) => ({ id: p.id, label: p.label, description: p.description })),
    { id: "custom", label: "Custom", description: "Free-form signals you supply below" },
  ];

  return (
    <div className="flex flex-wrap gap-2">
      {all.map((p) => {
        const active = selected.includes(p.id);
        return (
          <button
            type="button"
            key={p.id}
            onClick={() => toggle(p.id)}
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
  );
}
