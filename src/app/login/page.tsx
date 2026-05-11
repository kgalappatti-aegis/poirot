import { signIn } from "@/auth";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <div className="mx-auto mt-24 max-w-sm rounded-xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
      <h1 className="mb-1 text-lg font-semibold">Poirot</h1>
      <p className="mb-4 text-sm text-neutral-600 dark:text-neutral-400">
        Sign in with your Adversarix Google account.
      </p>
      <form
        action={async () => {
          "use server";
          await signIn("google", { redirectTo: "/" });
        }}
      >
        <button className="w-full rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900">
          Continue with Google
        </button>
      </form>
      {error ? (
        <p className="mt-3 text-sm text-red-600">
          {error === "AccessDenied"
            ? "That email isn't on the allowlist."
            : "Sign-in failed. Try again."}
        </p>
      ) : null}
    </div>
  );
}
