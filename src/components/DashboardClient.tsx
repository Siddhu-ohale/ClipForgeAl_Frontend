"use client";

import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { apiFetch } from "@/lib/api";
import type { DashboardSummary } from "@/lib/dashboard";
import type { HealthReport } from "@/lib/health";
import { cn } from "@/lib/utils";

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const idx = Math.min(
    units.length - 1,
    Math.floor(Math.log(bytes) / Math.log(1024))
  );
  const val = bytes / Math.pow(1024, idx);
  return `${val >= 10 || idx === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[idx]}`;
}

function formatRelativeDay(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60_000);
  if (diffMins < 5) return "Just now";
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  if (sameDay) return "Today";
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (
    date.getFullYear() === yesterday.getFullYear() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getDate() === yesterday.getDate()
  ) {
    return "Yesterday";
  }
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function statusPillLabel(status: string): string {
  switch (status) {
    case "completed":
      return "Done";
    case "processing":
    case "queued":
      return "Running";
    case "failed":
      return "Failed";
    case "cancelled":
      return "Cancelled";
    default:
      return "Draft";
  }
}

export function DashboardClient({
  initialSummary,
  initialHealth,
}: {
  initialSummary: DashboardSummary;
  initialHealth: HealthReport;
}) {
  const queryClient = useQueryClient();
  const [refreshingHealth, setRefreshingHealth] = useState(false);

  const { data: summary = initialSummary } = useQuery<DashboardSummary>({
    queryKey: ["dashboard-summary"],
    queryFn: async () => {
      const res = await apiFetch("/api/dashboard");
      if (!res.ok) throw new Error("Failed to fetch dashboard summary");
      return res.json();
    },
    initialData: initialSummary,
  });

  const { data: health = initialHealth } = useQuery<HealthReport>({
    queryKey: ["service-health"],
    queryFn: async () => {
      const res = await apiFetch("/api/health");
      return res.json();
    },
    initialData: initialHealth,
  });

  async function handleRecheckHealth() {
    setRefreshingHealth(true);
    try {
      const res = await apiFetch("/api/health?refresh=1");
      const fresh: HealthReport = await res.json();
      queryClient.setQueryData(["service-health"], fresh);
    } finally {
      setRefreshingHealth(false);
    }
  }

  const connectedCount = health.services.filter(
    (s) => s.state === "connected"
  ).length;
  const issueCount = health.services.length - connectedCount;

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-[28px] md:text-[32px] font-extrabold tracking-tight text-[#111111]">
            Dashboard
          </h1>
          <p className="mt-1 text-[15px] text-[#52525b]">
            Welcome back. Here is what is happening.
          </p>
        </div>
        <Link
          href="/projects/new"
          className="cf-btn-primary w-full sm:w-auto min-h-[44px]"
        >
          New project
        </Link>
      </div>

      {/* Top Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        <div className="cf-card p-4 md:p-5">
          <div className="text-[26px] md:text-[32px] font-extrabold leading-none">
            {summary.stats.videos}
          </div>
          <div className="mt-2 text-[13px] text-[#52525b]">Videos</div>
        </div>

        <div className="cf-card p-4 md:p-5">
          <div className="text-[26px] md:text-[32px] font-extrabold leading-none">
            {summary.stats.shorts}
          </div>
          <div className="mt-2 text-[13px] text-[#52525b]">Shorts</div>
        </div>

        <div className="cf-card p-4 md:p-5">
          <div className="text-[26px] md:text-[32px] font-extrabold leading-none">
            {summary.stats.jobsRunning}
          </div>
          <div className="mt-2 text-[13px] text-[#52525b]">Jobs running</div>
        </div>

        <div className="cf-card p-4 md:p-5">
          <div className="text-[26px] md:text-[32px] font-extrabold leading-none">
            {summary.stats.completed}
          </div>
          <div className="mt-2 text-[13px] text-[#52525b]">Completed</div>
        </div>
      </div>

      {/* Storage Used Card */}
      <div className="cf-card mt-3 md:mt-4 p-4 md:p-5">
        <div className="text-[26px] md:text-[32px] font-extrabold leading-none">
          {formatBytes(summary.stats.storageBytes)}
        </div>
        <div className="mt-2 text-[13px] text-[#52525b]">Storage used</div>
      </div>

      {/* Bottom 2-column Row */}
      <div className="mt-4 md:mt-5 grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-4 md:gap-5">
        {/* Recent Projects */}
        <section className="cf-card">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[16px] font-bold">Recent projects</h2>
            <Link
              href="/projects"
              className="text-[13px] font-medium text-[#52525b] hover:text-[#111111]"
            >
              View all
            </Link>
          </div>

          {summary.recentProjects.length === 0 ? (
            <div className="border-t border-[#e4e4e7] pt-5 pb-2 text-[14px] text-[#52525b]">
              <p>No projects yet. Upload a video to create your first Shorts.</p>
              <Link
                href="/projects/new"
                className="cf-btn-secondary mt-4 min-h-[40px] text-[14px] py-2 px-4"
              >
                Upload a video
              </Link>
            </div>
          ) : (
            <div>
              {summary.recentProjects.map((project) => {
                const isRunning =
                  project.status === "processing" ||
                  project.status === "queued";
                return (
                  <Link
                    key={project.id}
                    href={`/projects/${project.id}`}
                    className="flex items-center justify-between gap-3 py-3.5 border-t border-[#e4e4e7] hover:bg-[#f4f4f5]/50 -mx-2 px-2 rounded-lg transition-colors"
                  >
                    <span className="font-bold text-[15px] text-[#111111] truncate min-w-0 flex-1">
                      {project.title}
                    </span>

                    <span className="hidden sm:inline text-[14px] text-[#52525b] shrink-0">
                      {isRunning
                        ? `${project.step} ${project.progress}%`
                        : `${project.shortsCount} Shorts`}
                    </span>

                    <span className="hidden sm:inline text-[14px] text-[#52525b] shrink-0 w-[82px] text-right">
                      {formatRelativeDay(project.createdAt)}
                    </span>

                    <span className="cf-chip text-[13px] shrink-0">
                      {isRunning
                        ? `${project.progress}%`
                        : statusPillLabel(project.status)}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Service Health */}
        <section className="cf-card">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[16px] font-bold">Service health</h2>
            <button
              type="button"
              onClick={handleRecheckHealth}
              disabled={refreshingHealth}
              aria-label="Re-check service health"
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#52525b] hover:text-[#111111] cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={cn(
                  "w-3.5 h-3.5",
                  refreshingHealth && "animate-spin"
                )}
              />
              <span>{refreshingHealth ? "Checking..." : "Re-check"}</span>
            </button>
          </div>

          <p className="md:hidden text-[14px] text-[#52525b] mb-3">
            {issueCount === 0
              ? `${connectedCount} connected`
              : `${connectedCount} connected, ${issueCount} issue${issueCount > 1 ? "s" : ""}`}
          </p>

          <div className="flex flex-col">
            {health.services.map((svc) => (
              <div
                key={svc.id}
                className="flex items-center justify-between gap-2.5 py-2 text-[15px]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={cn(
                      "w-2.5 h-2.5 rounded-full shrink-0",
                      svc.state === "connected"
                        ? "bg-[#16a34a]"
                        : "bg-[#dc2626]"
                    )}
                    aria-hidden="true"
                  />
                  <span className="text-[#111111] truncate">{svc.label}</span>
                </div>
                {typeof svc.latencyMs === "number" && (
                  <span className="text-[12px] text-[#52525b] shrink-0">
                    {svc.latencyMs}ms
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
