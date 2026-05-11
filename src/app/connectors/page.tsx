import { ConnectorStatus } from "@/components/connector-status";

export const dynamic = "force-dynamic";

export default function ConnectorsPage() {
  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-semibold tracking-tight">Connectors</h1>
        <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
          Set the listed environment variables to enable each connector. Restart the dev server (or redeploy) after changes.
        </p>
      </header>
      <ConnectorStatus />
    </div>
  );
}
