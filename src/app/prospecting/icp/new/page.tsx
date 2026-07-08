import { IcpForm } from "@/components/icp-form";

export default function NewIcpPage() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="mb-1 text-xl font-semibold tracking-tight">New ICP profile</h1>
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          Reusable — prospecting runs reference it, and keep a snapshot if it changes.
        </p>
      </div>
      <IcpForm />
    </div>
  );
}
