"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/utils";

export interface ProjectListItem {
  id: string;
  title: string;
  status: string;
  shortsCount: number;
  durationSec: number;
  progress: number;
  step: string;
  createdAt: string;
}

export interface ProjectsListResponse {
  page: number;
  limit: number;
  total: number;
  projects: ProjectListItem[];
}

function formatDurationShort(sec: number): string {
  if (!sec || sec <= 0) return "—";
  if (sec >= 3600) {
    const h = Math.floor(sec / 3600);
    const m = Math.round((sec % 3600) / 60);
    return m > 0 ? `${h} h ${m} min` : `${h} h`;
  }
  const m = Math.max(1, Math.round(sec / 60));
  return `${m} min`;
}

function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function statusLabel(status: string): string {
  switch (status) {
    case "completed":
      return "Completed";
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

const FILTERS = [
  { id: "all", label: "All" },
  { id: "running", label: "Running" },
  { id: "completed", label: "Completed" },
  { id: "failed", label: "Failed" },
];

export function ProjectsClient({
  initialData,
}: {
  initialData: ProjectsListResponse;
}) {
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);

  const { data = initialData } = useQuery<ProjectsListResponse>({
    queryKey: ["projects-list", statusFilter, page],
    queryFn: async () => {
      const res = await apiFetch(
        `/api/projects?status=${encodeURIComponent(statusFilter)}&page=${page}&limit=10`
      );
      if (!res.ok) throw new Error("Failed to fetch projects");
      return res.json();
    },
    initialData: statusFilter === "all" && page === 1 ? initialData : undefined,
  });

  const totalPages = Math.max(1, Math.ceil(data.total / data.limit));

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
        <div>
          <h1 className="text-[28px] md:text-[32px] font-extrabold tracking-tight text-[#111111]">
            My projects
          </h1>
          <p className="mt-1 text-[15px] text-[#52525b]">
            All your uploaded videos.
          </p>
        </div>
        <Link
          href="/projects/new"
          className="cf-btn-primary w-full sm:w-auto min-h-[44px]"
        >
          New project
        </Link>
      </div>

      {/* Filter Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-4">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => {
              setStatusFilter(f.id);
              setPage(1);
            }}
            className={cn(
              "cf-chip cursor-pointer shrink-0",
              statusFilter === f.id && "cf-chip-active"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Projects Card */}
      <div className="cf-card">
        {data.projects.length === 0 ? (
          <div className="text-[14px] text-[#52525b]">
            <p>No projects match this filter yet.</p>
            <Link
              href="/projects/new"
              className="cf-btn-secondary mt-4 min-h-[40px] text-[14px] py-2 px-4"
            >
              Upload a video
            </Link>
          </div>
        ) : (
          <div>
            {data.projects.map((p, idx) => (
              <Link
                key={p.id}
                href={`/projects/${p.id}`}
                className={cn(
                  "flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 py-3.5 hover:bg-[#f4f4f5]/50 -mx-2 px-2 rounded-lg transition-colors",
                  idx > 0 && "border-t border-[#e4e4e7]"
                )}
              >
                <span className="font-bold text-[15px] text-[#111111] truncate min-w-0 flex-1">
                  {p.title}
                </span>

                <span className="text-[14px] text-[#52525b] shrink-0 sm:w-[170px]">
                  {formatDurationShort(p.durationSec)}
                  {p.shortsCount > 0 ? `, ${p.shortsCount} Shorts` : ""}
                </span>

                <span className="hidden sm:inline text-[14px] text-[#52525b] shrink-0 w-[90px]">
                  {formatShortDate(p.createdAt)}
                </span>

                <span className="cf-chip text-[13px] self-start sm:self-auto shrink-0">
                  {statusLabel(p.status)}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {data.total > 0 && (
        <div className="mt-4 flex items-center justify-between text-[13px] text-[#52525b]">
          <span>
            Page {page} of {totalPages}
          </span>
          {totalPages > 1 && (
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="cf-chip cursor-pointer disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="cf-chip cursor-pointer disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
