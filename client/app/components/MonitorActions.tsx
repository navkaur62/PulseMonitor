
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type MonitorActionsProps = {
  monitor: {
    id: string;
    name: string;
    url: string;
    method: string;
    intervalSec: number;
    isActive: boolean;
  };
};

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const methods = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD"];

export default function MonitorActions({ monitor }: MonitorActionsProps) {
  const router = useRouter();

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(monitor.name);
  const [url, setUrl] = useState(monitor.url);
  const [method, setMethod] = useState(monitor.method);
  const [intervalSec, setIntervalSec] = useState(
    String(monitor.intervalSec)
  );
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setIsError(false);

    try {
      const response = await fetch(
        `${API_URL}/api/monitors/${monitor.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            url: url.trim(),
            method,
            intervalSec: Number(intervalSec),
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to update monitor.");
      }

      setIsEditing(false);
      setMessage("Monitor updated successfully!");
      router.refresh();
    } catch (error) {
      setIsError(true);
      setMessage(
        error instanceof Error ? error.message : "Update failed."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleToggleStatus() {
    setLoading(true);
    setMessage("");
    setIsError(false);

    try {
      const response = await fetch(
        `${API_URL}/api/monitors/${monitor.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            isActive: !monitor.isActive,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Failed to change monitor status."
        );
      }

      setMessage(
        monitor.isActive
          ? "Monitor paused successfully!"
          : "Monitor resumed successfully!"
      );

      router.refresh();
    } catch (error) {
      setIsError(true);
      setMessage(
        error instanceof Error
          ? error.message
          : "Failed to change monitor status."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${monitor.name}"? Its associated health checks and incidents will also be deleted.`
    );

    if (!confirmed) return;

    setLoading(true);
    setMessage("");
    setIsError(false);

    try {
      const response = await fetch(
        `${API_URL}/api/monitors/${monitor.id}`,
        { method: "DELETE" }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to delete monitor.");
      }

      router.refresh();
    } catch (error) {
      setIsError(true);
      setMessage(
        error instanceof Error ? error.message : "Delete failed."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-w-[150px] space-y-2">
      {isEditing && (
        <form
          onSubmit={handleUpdate}
          className="space-y-3 rounded-lg border border-slate-700 bg-[#0c1422] p-3"
        >
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Monitor name"
            required
            maxLength={100}
            className="w-full rounded border border-slate-700 bg-[#101a2a] px-3 py-2 text-sm text-white"
          />

          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com"
            required
            className="w-full rounded border border-slate-700 bg-[#101a2a] px-3 py-2 text-sm text-white"
          />

          <select
            value={method}
            onChange={(e) => setMethod(e.target.value)}
            className="w-full rounded border border-slate-700 bg-[#101a2a] px-3 py-2 text-sm text-white"
          >
            {methods.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <select
            value={intervalSec}
            onChange={(e) => setIntervalSec(e.target.value)}
            className="w-full rounded border border-slate-700 bg-[#101a2a] px-3 py-2 text-sm text-white"
          >
            <option value="10">10 seconds</option>
            <option value="30">30 seconds</option>
            <option value="60">60 seconds</option>
            <option value="120">2 minutes</option>
            <option value="300">5 minutes</option>
            <option value="600">10 minutes</option>
            <option value="1800">30 minutes</option>
            <option value="3600">1 hour</option>
          </select>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={loading}
              className="rounded bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
            >
              {loading ? "Saving..." : "Save"}
            </button>

            <button
              type="button"
              onClick={() => setIsEditing(false)}
              disabled={loading}
              className="rounded bg-slate-700 px-3 py-2 text-xs text-white"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {!isEditing && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setMessage("");
              setIsEditing(true);
            }}
            disabled={loading}
            className="rounded bg-blue-600/15 px-3 py-2 text-xs font-semibold text-blue-400 hover:bg-blue-600/25 disabled:opacity-50"
          >
            Edit
          </button>

          <button
            type="button"
            onClick={handleToggleStatus}
            disabled={loading}
            className={`rounded px-3 py-2 text-xs font-semibold disabled:opacity-50 ${
              monitor.isActive
                ? "bg-amber-500/15 text-amber-400 hover:bg-amber-500/25"
                : "bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25"
            }`}
          >
            {loading
              ? "Please wait..."
              : monitor.isActive
                ? "Pause"
                : "Resume"}
          </button>

          <button
            type="button"
            onClick={handleDelete}
            disabled={loading}
            className="rounded bg-red-500/15 px-3 py-2 text-xs font-semibold text-red-400 hover:bg-red-500/25 disabled:opacity-50"
          >
            {loading ? "Please wait..." : "Delete"}
          </button>
        </div>
      )}

      {message && (
        <p
          role="alert"
          className={`text-xs ${
            isError ? "text-red-400" : "text-emerald-400"
          }`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
