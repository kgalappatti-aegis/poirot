"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { IcpPersonaId } from "@/lib/types";
import { IcpProfileRow } from "@/lib/schema";
import { personaLabel } from "@/lib/persona-presets";

function criteriaSummary(row: IcpProfileRow): string {
  const parts: string[] = [];
  const c = row.criteria;
  if (c.industries.length > 0) parts.push(c.industries.join(", "));
  const { min, max } = c.employeeRange;
  if (min !== undefined || max !== undefined) {
    parts.push(
      min !== undefined && max !== undefined
        ? `${min}–${max} employees`
        : min !== undefined
          ? `${min}+ employees`
          : `up to ${max} employees`,
    );
  }
  if (c.geographies.length > 0) parts.push(c.geographies.join(", "));
  if (row.triggerSignals.length > 0)
    parts.push(`${row.triggerSignals.length} trigger${row.triggerSignals.length > 1 ? "s" : ""}`);
  return parts.join(" · ") || "No criteria set";
}

export function IcpList({ profiles }: { profiles: IcpProfileRow[] }) {
  const router = useRouter();

  const remove = async (row: IcpProfileRow) => {
    if (!confirm(`Delete "${row.name}"? Runs keep a snapshot of this ICP.`)) return;
    const res = await fetch(`/api/icp/${row.id}`, { method: "DELETE" });
    if (res.ok) router.refresh();
  };

  if (profiles.length === 0) {
    return (
      <p className="text-sm text-neutral-500">
        No ICP profiles yet — create one to start prospecting.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {profiles.map((p) => (
        <div
          key={p.id}
          className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-medium">{p.name}</p>
              {p.description ? (
                <p className="mt-0.5 text-sm text-neutral-500">{p.description}</p>
              ) : null}
              <p className="mt-1 text-xs text-neutral-500">{criteriaSummary(p)}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {p.targetPersonas.map((id: IcpPersonaId) => (
                  <span
                    key={id}
                    className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
                  >
                    {personaLabel(id)}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-3 text-sm">
              <Link
                href={`/prospecting/icp/${p.id}`}
                className="text-neutral-600 underline-offset-2 hover:underline dark:text-neutral-400"
              >
                Edit
              </Link>
              <button
                type="button"
                onClick={() => remove(p)}
                className="text-red-600 underline-offset-2 hover:underline"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
