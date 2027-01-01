
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type ManualHealthCheckProps = {
  monitorId: string;
};

type HealthCheckResult = {
  isUp: boolean;
  statusCode: number | null;
  responseTimeMs: number | null;
  errorMessage: string | null;
};

export default function ManualHealthCheck({
  monitorId,
}: ManualHealthCheckProps) {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<HealthCheckResult | null>(null);
  const [error, setError] = useState("");

  async function handleCheck() {
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch(
        `${API_URL}/api/health-checks/${monitorId}`,
        {
          method: "POST",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to complete health check."
        );
      }

      setResult(data.data);

      // Refresh server-rendered monitor details and history.
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mb-8 rounded-xl border border-slate-800 bg-[#101a2a] p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">
            Manual Health Check
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Check your monitor immediately without waiting for its next scheduled check.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCheck}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              Checking...
            </>
          ) : (
            <>
              <span>↻</span>
              Check Now
            </>
          )}
        </button>
      </div>

      {result && (
        <div
          className={`mt-5 rounded-lg border p-4 ${
            result.isUp
              ? "border-emerald-500/30 bg-emerald-500/10"
              : "border-red-500/30 bg-red-500/10"
          }`}
        >
          <p
            className={`font-semibold ${
              result.isUp ? "text-emerald-400" : "text-red-400"
            }`}
          >
            {result.isUp
              ? "✓ Monitor is UP"
              : "✕ Monitor is DOWN"}
          </p>

          <div className="mt-3 flex flex-wrap gap-5 text-sm text-slate-300">
            <span>
              HTTP Status: {result.statusCode ?? "—"}
            </span>
            <span>
              Response Time:{" "}
              {result.responseTimeMs !== null
                ? `${result.responseTimeMs} ms`
                : "—"}
            </span>
          </div>

          {result.errorMessage && (
            <p className="mt-3 text-sm text-red-400">
              {result.errorMessage}
            </p>
          )}
        </div>
      )}

      {error && (
        <p className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
          {error}
        </p>
      )}
    </section>
  );
}
