import { connectors } from "@/lib/connectors";
import { focusLabel } from "@/lib/focus-presets";
import { FocusAreaId } from "@/lib/types";

export function ConnectorStatus() {
  return (
    <ul className="space-y-3">
      {connectors.map((c) => {
        const configured = c.isConfigured();
        const focusList =
          c.servesFocusAreas === "all"
            ? "All focus areas"
            : c.servesFocusAreas.map((id: FocusAreaId) => focusLabel(id)).join(", ");
        return (
          <li
            key={c.id}
            className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-medium">{c.label}</p>
                <p className="mt-0.5 text-sm text-neutral-600 dark:text-neutral-400">{c.description}</p>
              </div>
              <span
                className={`shrink-0 rounded px-2 py-0.5 text-xs font-medium ${
                  configured
                    ? "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-200"
                    : "bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
                }`}
              >
                {configured ? "configured" : "missing key"}
              </span>
            </div>
            <dl className="mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
              <div>
                <dt className="uppercase tracking-wider text-neutral-500">Focus areas</dt>
                <dd className="mt-0.5">{focusList}</dd>
              </div>
              <div>
                <dt className="uppercase tracking-wider text-neutral-500">Required env vars</dt>
                <dd className="mt-0.5 font-mono">
                  {c.requiredEnvVars.length > 0 ? c.requiredEnvVars.join(", ") : "—"}
                </dd>
              </div>
            </dl>
          </li>
        );
      })}
    </ul>
  );
}
