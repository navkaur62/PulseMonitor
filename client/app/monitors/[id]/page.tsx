import ManualHealthCheck from "../../components/ManualHealthCheck";
import Link from "next/link";
import { notFound } from "next/navigation";
export const instant = false;
const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type HealthCheck = {
  id: string;
  statusCode: number | null;
  responseTimeMs: number | null;
  isUp: boolean;
  errorMessage: string | null;
  checkedAt: string;
};

type Incident = {
  id: string;
  title: string;
  description: string | null;
  startedAt: string;
  resolvedAt: string | null;
};

type Monitor = {
  id: string;
  name: string;
  url: string;
  method: string;
  intervalSec: number;
  isActive: boolean;
  createdAt: string;
  healthChecks: HealthCheck[];
  incidents: Incident[];
};

type MonitorStats = {
  totalChecks: number;
  successfulChecks: number;
  failedChecks: number;
  uptimePercentage: number | null;
  averageResponseTimeMs: number | null;
};

async function getData(id: string) {
  const [monitorResponse, statsResponse, historyResponse] =
    await Promise.all([
      fetch(`${API_URL}/api/monitors/${id}`, {
        cache: "no-store",
      }),
      fetch(`${API_URL}/api/monitors/${id}/stats`, {
        cache: "no-store",
      }),
      fetch(`${API_URL}/api/monitors/${id}/history`, {
        cache: "no-store",
      }),
    ]);

  if (monitorResponse.status === 404) {
    notFound();
  }

  if (!monitorResponse.ok) {
    throw new Error("Unable to fetch monitor information.");
  }

  const monitorResult = await monitorResponse.json();
  const statsResult = statsResponse.ok
    ? await statsResponse.json()
    : { data: null };
  const historyResult = historyResponse.ok
    ? await historyResponse.json()
    : { data: [] };

  return {
    monitor: monitorResult.data as Monitor,
    stats: statsResult.data as MonitorStats | null,
    history: (historyResult.data ?? []) as HealthCheck[],
  };
}

function formatDate(value: string) {
  return new Date(value).toLocaleString();
}

function formatDuration(value: number | null) {
  return typeof value === "number" ? `${value} ms` : "—";
}

export default async function MonitorDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let data;

  try {
    data = await getData(id);
  } catch (error) {
    console.error("Monitor details error:", error);

    return (
      <main className="min-h-screen bg-[#080d18] p-6 text-slate-100 md:p-10">
        <div className="mx-auto max-w-5xl rounded-xl border border-red-500/30 bg-red-500/10 p-6">
          <h1 className="text-xl font-bold text-red-400">
            Unable to load monitor
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Check whether your backend server is running.
          </p>
          <Link
            href="/"
            className="mt-5 inline-block rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
          >
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  const { monitor, stats, history } = data;
  const incidents = monitor.incidents ?? [];

  const healthStatus = !monitor.isActive
    ? "Paused"
    : history.length === 0
      ? "No Data"
      : history[0].isUp
        ? "Up"
        : "Down";

  const healthColor =
    healthStatus === "Up"
      ? "text-emerald-400 bg-emerald-500/10"
      : healthStatus === "Down"
        ? "text-red-400 bg-red-500/10"
        : "text-amber-400 bg-amber-500/10";

  const cards = [
    {
      label: "Total Checks",
      value: stats?.totalChecks ?? 0,
      color: "text-blue-400",
    },
    {
      label: "Successful Checks",
      value: stats?.successfulChecks ?? 0,
      color: "text-emerald-400",
    },
    {
      label: "Failed Checks",
      value: stats?.failedChecks ?? 0,
      color: "text-red-400",
    },
    {
      label: "Uptime",
      value:
        stats?.uptimePercentage !== null &&
        stats?.uptimePercentage !== undefined
          ? `${stats.uptimePercentage.toFixed(2)}%`
          : "—",
      color: "text-blue-400",
    },
  ];

  return (
    <main className="min-h-screen bg-[#080d18] px-5 py-8 text-slate-100 md:px-10">
      <div className="mx-auto max-w-7xl">
        <Link
          href="/"
          className="text-sm font-medium text-blue-400 hover:text-blue-300"
        >
          ← Back to Dashboard
        </Link>

        <header className="mb-8 mt-6">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight">
              {monitor.name}
            </h1>

            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${healthColor}`}
            >
              {healthStatus}
            </span>
          </div>

          <p className="mt-3 break-all text-sm text-slate-400">
            {monitor.url}
          </p>

          <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-500">
            <span>Method: {monitor.method}</span>
            <span>Interval: {monitor.intervalSec}s</span>
            <span>Created: {formatDate(monitor.createdAt)}</span>
          </div>
        </header>
        <ManualHealthCheck monitorId={monitor.id} />
        <section className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => (
            <article
              key={card.label}
              className="rounded-xl border border-slate-800 bg-[#101a2a] p-5"
            >
              <p className="text-sm text-slate-400">
                {card.label}
              </p>
              <p className={`mt-4 text-3xl font-bold ${card.color}`}>
                {card.value}
              </p>
            </article>
          ))}
        </section>

        <section className="mb-8 rounded-xl border border-slate-800 bg-[#101a2a] p-6">
          <h2 className="text-lg font-semibold">
            Performance Overview
          </h2>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <p className="text-sm text-slate-400">
                Average Response Time
              </p>
              <p className="mt-2 text-2xl font-bold text-blue-400">
                {formatDuration(stats?.averageResponseTimeMs ?? null)}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-400">
                Monitoring Frequency
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-200">
                Every {monitor.intervalSec} seconds
              </p>
            </div>
          </div>
        </section>

        <section className="mb-8 overflow-hidden rounded-xl border border-slate-800 bg-[#101a2a]">
          <div className="border-b border-slate-800 p-6">
            <h2 className="text-lg font-semibold">
              Health Check History
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Recent monitoring results
            </p>
          </div>

          {history.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">
              No health checks available yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="bg-[#0c1422] text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">HTTP Code</th>
                    <th className="px-5 py-4">Response Time</th>
                    <th className="px-5 py-4">Checked At</th>
                  </tr>
                </thead>

                <tbody>
                  {history.map((check) => (
                    <tr
                      key={check.id}
                      className="border-t border-slate-800/70"
                    >
                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            check.isUp
                              ? "bg-emerald-500/10 text-emerald-400"
                              : "bg-red-500/10 text-red-400"
                          }`}
                        >
                          {check.isUp ? "UP" : "DOWN"}
                        </span>
                        {check.errorMessage && (
                          <p className="mt-2 max-w-xs text-xs text-red-400">
                            {check.errorMessage}
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-4 text-slate-300">
                        {check.statusCode ?? "—"}
                      </td>

                      <td className="px-5 py-4 text-slate-300">
                        {formatDuration(check.responseTimeMs)}
                      </td>

                      <td className="px-5 py-4 text-slate-400">
                        {formatDate(check.checkedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-800 bg-[#101a2a]">
          <div className="border-b border-slate-800 p-6">
            <h2 className="text-lg font-semibold">
              Incident History
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Recorded incidents for this monitor
            </p>
          </div>

          {incidents.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">
              No incidents recorded.
            </p>
          ) : (
            <div className="divide-y divide-slate-800">
              {incidents.map((incident) => (
                <article key={incident.id} className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="font-semibold text-slate-200">
                      {incident.title}
                    </h3>

                    <span
                      className={`rounded-full px-3 py-1 text-xs ${
                        incident.resolvedAt
                          ? "bg-emerald-500/10 text-emerald-400"
                          : "bg-red-500/10 text-red-400"
                      }`}
                    >
                      {incident.resolvedAt ? "Resolved" : "Open"}
                    </span>
                  </div>

                  {incident.description && (
                    <p className="mt-2 text-sm text-slate-400">
                      {incident.description}
                    </p>
                  )}

                  <p className="mt-3 text-xs text-slate-500">
                    Started: {formatDate(incident.startedAt)}
                  </p>

                  {incident.resolvedAt && (
                    <p className="mt-1 text-xs text-slate-500">
                      Resolved: {formatDate(incident.resolvedAt)}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
