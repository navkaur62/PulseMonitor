import AddMonitor from "./components/AddMonitor";
import MonitorActions from "./components/MonitorActions";
import Link from "next/link";
export const instant = false;
type Monitor = {
  id: string;
  name: string;
  url: string;
  method: string;
  intervalSec: number;
  isActive: boolean;
  createdAt: string;
};

type MonitorStats = {
  totalChecks: number;
  successfulChecks: number;
  failedChecks: number;
  uptimePercentage: number;
  averageResponseTimeMs: number;
};

type HealthCheck = {
  statusCode: number | null;
  responseTimeMs: number;
  isUp: boolean;
  errorMessage: string | null;
  checkedAt: string;
};

type MonitorDashboard = {
  monitor: Monitor;
  stats: MonitorStats | null;
  latestCheck: HealthCheck | null;
};

const apiUrl =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

async function getMonitors(): Promise<Monitor[]> {
  const response = await fetch(`${apiUrl}/api/monitors`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`API returned status ${response.status}`);
  }

  const result = await response.json();
  return Array.isArray(result.data) ? result.data : [];
}

async function getMonitorDashboard(
  monitor: Monitor
): Promise<MonitorDashboard> {
  let stats: MonitorStats | null = null;
  let latestCheck: HealthCheck | null = null;

  try {
    const response = await fetch(
      `${apiUrl}/api/monitors/${monitor.id}/stats`,
      { cache: "no-store" }
    );

    if (response.ok) {
      const result = await response.json();
      stats = result.data ?? null;
    }
  } catch (error) {
    console.error(`Failed to fetch stats for ${monitor.name}`, error);
  }

  try {
    const response = await fetch(
      `${apiUrl}/api/monitors/${monitor.id}/history`,
      { cache: "no-store" }
    );

    if (response.ok) {
      const result = await response.json();
      const history = Array.isArray(result.data) ? result.data : [];
      latestCheck = history[0] ?? null;
    }
  } catch (error) {
    console.error(`Failed to fetch history for ${monitor.name}`, error);
  }

  return { monitor, stats, latestCheck };
}

export default async function Home() {
  let monitors: Monitor[] = [];
  let apiError = false;

  try {
    monitors = await getMonitors();
  } catch (error) {
    console.error("Failed to fetch monitors:", error);
    apiError = true;
  }

  const dashboardData = await Promise.all(
    monitors.map((monitor) => getMonitorDashboard(monitor))
  );

  const activeMonitors = monitors.filter((monitor) => monitor.isActive);
  const pausedMonitors = monitors.filter((monitor) => !monitor.isActive);

  const upMonitors = dashboardData.filter(
    (item) => item.monitor.isActive && item.latestCheck?.isUp === true
  );

  const downMonitors = dashboardData.filter(
    (item) => item.monitor.isActive && item.latestCheck?.isUp === false
  );

  const stats = [
    {
      label: "Total Monitors",
      value: monitors.length,
      note: "All configured monitors",
      icon: "◉",
      color: "text-blue-400",
    },
    {
      label: "Active Monitors",
      value: activeMonitors.length,
      note: "Monitoring is enabled",
      icon: "✓",
      color: "text-emerald-400",
    },
    {
      label: "Currently Up",
      value: upMonitors.length,
      note: "Latest health check successful",
      icon: "↑",
      color: "text-emerald-400",
    },
    {
      label: "Currently Down",
      value: downMonitors.length,
      note: "Latest health check failed",
      icon: "!",
      color: "text-red-400",
    },
  ];

  return (
    <main className="min-h-screen bg-[#080d18] text-slate-100 md:flex">
      <aside className="w-full border-b border-slate-800 bg-[#0c1422] px-6 py-6 md:min-h-screen md:w-64 md:border-b-0 md:border-r">
        <div className="mb-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500 text-xl font-bold">
            P
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-wide">PulseMonitor</h1>
            <p className="text-xs text-slate-500">Uptime Monitoring</p>
          </div>
        </div>

        <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
          Workspace
        </p>

        <nav className="flex flex-wrap gap-2 md:flex-col">
          {[
            ["▦", "Overview"],
            ["◉", "Monitors"],
            ["◷", "Incidents"],
            ["▤", "Analytics"],
          ].map(([icon, label], index) => (
            <a
              key={label}
              href="#"
              className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm transition ${
                index === 0
                  ? "bg-blue-500/15 font-semibold text-blue-400"
                  : "text-slate-400 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <span className="text-lg">{icon}</span>
              {label}
            </a>
          ))}
        </nav>

        <div className="mt-10 rounded-xl border border-slate-800 bg-[#111d2e] p-4">
          <p className="text-sm font-semibold">Backend status</p>
          <div
            className={`mt-3 flex items-center gap-2 text-xs ${
              apiError ? "text-red-400" : "text-emerald-400"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                apiError ? "bg-red-400" : "bg-emerald-400"
              }`}
            />
            {apiError ? "Connection failed" : "Connected"}
          </div>
          <p className="mt-2 text-xs leading-5 text-slate-500">
            {apiError
              ? "Check whether your backend server is running."
              : "Your dashboard is receiving backend data."}
          </p>
        </div>

        <div className="mt-8 hidden border-t border-slate-800 pt-5 md:block">
          <p className="text-xs text-slate-500">PulseMonitor v1.0</p>
          <p className="mt-1 text-xs text-slate-600">
            API Monitoring Platform
          </p>
        </div>
      </aside>

      <section className="min-w-0 flex-1 px-5 py-7 md:px-10">
        <header className="mb-9 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm text-slate-500">Workspace / Overview</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight">
              Dashboard
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Monitor your services and track their availability.
            </p>
          </div>

          <a
            href="#monitors"
            className="rounded-lg bg-blue-600 px-5 py-3 text-center text-sm font-semibold text-white transition hover:bg-blue-500"
          >
            + View Monitors
          </a>
        </header>

        {apiError && (
          <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            Unable to connect to the backend. Make sure the Express
            server is running on port 5000.
          </div>
        )}

        <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <article
              key={stat.label}
              className="rounded-xl border border-slate-800 bg-[#101a2a] p-5"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-400">{stat.label}</p>
                <span className={`text-xl ${stat.color}`}>
                  {stat.icon}
                </span>
              </div>
              <p className="mt-5 text-3xl font-bold">{stat.value}</p>
              <p className="mt-2 text-xs text-slate-500">{stat.note}</p>
            </article>
          ))}
        </div>
{/* Add Monitor Section */}
<div className="mb-8">
  <AddMonitor />
</div>
        <section
          id="monitors"
          className="rounded-xl border border-slate-800 bg-[#101a2a] p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold">Your Monitors</h3>
              <p className="mt-1 text-sm text-slate-500">
                Live monitoring information from your backend
              </p>
            </div>
            <span className="rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-400">
              {monitors.length} monitors
            </span>
          </div>

          {monitors.length === 0 ? (
            <div className="mt-8 rounded-lg border border-dashed border-slate-700 px-5 py-12 text-center">
              <h4 className="font-semibold">No monitors found</h4>
              <p className="mt-2 text-sm text-slate-500">
                Add a monitor through your backend API to see it here.
              </p>
            </div>
          ) : (
            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[950px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3 font-medium">Monitor</th>
                    <th className="px-4 py-3 font-medium">Method</th>
                    <th className="px-4 py-3 font-medium">Interval</th>
                    <th className="px-4 py-3 font-medium">Health</th>
                    <th className="px-4 py-3 font-medium">Uptime</th>
                    <th className="px-4 py-3 font-medium">Avg Response</th>
                    <th className="px-4 py-3 font-medium">Last HTTP</th>
                    <th className="px-4 py-3 font-medium">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {dashboardData.map((item) => {
                    const { monitor, stats, latestCheck } = item;

                    const healthStatus = !monitor.isActive
                      ? "Paused"
                      : latestCheck === null
                        ? "No Data"
                        : latestCheck.isUp
                          ? "Up"
                          : "Down";

                    const healthColor =
                      healthStatus === "Up"
                        ? "bg-emerald-500/10 text-emerald-400"
                        : healthStatus === "Down"
                          ? "bg-red-500/10 text-red-400"
                          : "bg-slate-700 text-slate-400";

                    return (
                      <tr
                        key={monitor.id}
                        className="border-b border-slate-800/70 last:border-0 hover:bg-slate-800/30"
                      >
                        <td className="px-4 py-4">
                          <Link
                             href={`/monitors/${monitor.id}`}
                             className="font-semibold text-blue-400 hover:text-blue-300"
                          >
                            {monitor.name}
                          </Link>
                          <p className="mt-1 max-w-xs truncate text-xs text-slate-500">
                            {monitor.url}
                          </p>
                        </td>

                        <td className="px-4 py-4 text-slate-400">
                          {monitor.method}
                        </td>

                        <td className="px-4 py-4 text-slate-400">
                          {monitor.intervalSec}s
                        </td>

                        <td className="px-4 py-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs ${healthColor}`}
                          >
                            {healthStatus}
                          </span>
                        </td>

                        <td className="px-4 py-4 font-medium text-slate-300">
                          {typeof stats?.uptimePercentage === "number"
                            ? `${stats.uptimePercentage.toFixed(2)}%`
                            : "—"}
                        </td>

                        <td className="px-4 py-4 text-slate-400">
                          {typeof stats?.averageResponseTimeMs === "number"
                            ? `${stats.averageResponseTimeMs} ms`
                            : "—"}
                        </td>

                        <td className="px-4 py-4 text-slate-400">
                          {typeof latestCheck?.statusCode === "number"
                            ? latestCheck.statusCode
                            : "—"}
                        </td>

                        <td className="px-4 py-4">
                          <MonitorActions monitor={monitor} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="mt-8 grid gap-4 sm:grid-cols-2">
          {dashboardData.map(({ monitor, stats }) => (
            <article
              key={monitor.id}
              className="rounded-xl border border-slate-800 bg-[#101a2a] p-5"
            >
              <h3 className="font-semibold text-slate-200">
                {monitor.name}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Health-check statistics
              </p>

              <div className="mt-5 grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-slate-500">Total Checks</p>
                  <p className="mt-1 text-xl font-bold">
                    {typeof stats?.totalChecks === "number" ? stats.totalChecks : "—"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Successful</p>
                  <p className="mt-1 text-xl font-bold text-emerald-400">
                    {typeof stats?.successfulChecks === "number" ? stats.successfulChecks : "—"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Failed</p>
                  <p className="mt-1 text-xl font-bold text-red-400">
                    {typeof stats?.failedChecks === "number" ? stats.failedChecks : "—"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Uptime</p>
                  <p className="mt-1 text-xl font-bold text-blue-400">
                    {typeof stats?.uptimePercentage === "number"
                      ? `${stats.uptimePercentage.toFixed(2)}%`
                      : "—"}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </section>

        <footer className="mt-10 border-t border-slate-800 pt-5 text-xs text-slate-600">
          PulseMonitor · Real-time API and website monitoring
        </footer>
      </section>
    </main>
  );
}
