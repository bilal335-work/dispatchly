"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function DemoLoginButton({
  label = "Open demo dispatch board",
  redirectTo = "/board",
  className,
}: {
  label?: string;
  redirectTo?: string;
  className?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDemoLogin() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Could not sign into demo company.");
      }
      router.push(redirectTo);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo login failed.");
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleDemoLogin}
        disabled={loading}
        className={
          className ??
          "inline-flex items-center justify-center rounded-md border border-[#161b18] bg-[#ffffff] px-4 py-2.5 text-sm font-semibold text-[#161b18] transition hover:bg-[#eaede9] disabled:opacity-60"
        }
      >
        {loading ? "Loading demo..." : label}
      </button>
      {error ? (
        <p className="mt-2 text-xs text-red-700" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
