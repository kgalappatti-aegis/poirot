import { login } from "./actions";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <div className="mx-auto mt-24 max-w-sm rounded-xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
      <h1 className="mb-1 text-lg font-semibold">Poirot</h1>
      <p className="mb-4 text-sm text-neutral-600 dark:text-neutral-400">Enter the app password.</p>
      <form action={login} className="space-y-3">
        <input
          name="password"
          type="password"
          autoFocus
          className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-500 dark:border-neutral-700 dark:bg-neutral-950"
          placeholder="Password"
        />
        {error ? <p className="text-sm text-red-600">Incorrect password.</p> : null}
        <button className="w-full rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900">
          Sign in
        </button>
      </form>
    </div>
  );
}
