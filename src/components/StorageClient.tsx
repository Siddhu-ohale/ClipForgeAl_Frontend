"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { apiFetch } from "@/lib/api";
import type { StorageItem, StorageSummary } from "@/lib/storage";

type StorageResponse = StorageSummary;

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const val = bytes / Math.pow(1024, idx);
  return `${val >= 10 || idx === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[idx]}`;
}

function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function StorageClient({
  initialData,
}: {
  initialData: StorageResponse;
}) {
  const queryClient = useQueryClient();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data = initialData } = useQuery<StorageResponse>({
    queryKey: ["storage-items"],
    queryFn: async () => {
      const res = await apiFetch("/api/storage");
      if (!res.ok) throw new Error("Failed to load storage items");
      return res.json();
    },
    initialData,
  });

  async function handleDelete(item: StorageItem) {
    setDeletingId(item.id);
    setError(null);
    try {
      const res = await apiFetch("/api/storage", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, kind: item.kind }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || "Delete failed");
      }
      await queryClient.invalidateQueries({ queryKey: ["storage-items"] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Delete failed");
    } finally {
      setDeletingId(null);
    }
  }

  // Free plan visual reference bar against 25 GB
  const pct = Math.min(
    100,
    Math.max(data.totalBytes > 0 ? 4 : 0, (data.totalBytes / (25 * 1024 * 1024 * 1024)) * 100)
  );

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-[28px] md:text-[32px] font-extrabold tracking-tight text-[#111111]">
          Cloud storage
        </h1>
        <p className="mt-1 text-[15px] text-[#52525b]">
          Files saved on Cloudinary.
        </p>
      </div>

      {/* Used storage bar */}
      <div className="cf-card max-w-[560px]">
        <div className="text-[16px] font-bold text-[#111111]">
          {formatBytes(data.totalBytes)} used
        </div>
        <div className="mt-3 w-full h-2.5 rounded-full bg-[#e4e4e7] overflow-hidden">
          <div
            className="h-full bg-[#6D4AFF] rounded-full transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {error && (
        <p className="mt-4 text-[14px] text-[#dc2626] font-medium">{error}</p>
      )}

      {/* File list */}
      <div className="cf-card mt-5">
        {data.items.length === 0 ? (
          <p className="text-[14px] text-[#52525b]">
            No videos stored in Cloudinary yet.
          </p>
        ) : (
          <div>
            {data.items.map((item, idx) => (
              <div
                key={item.id}
                className={
                  idx === 0
                    ? "flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3"
                    : "flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 border-t border-[#e4e4e7]"
                }
              >
                <div className="font-bold text-[15px] text-[#111111] truncate min-w-0 flex-1">
                  {item.filename}
                </div>

                <div className="text-[14px] text-[#52525b] shrink-0 sm:w-[160px]">
                  {item.kind === "original" ? "Original" : "Short"},{" "}
                  {formatBytes(item.bytes)}
                </div>

                <div className="text-[14px] text-[#52525b] shrink-0 sm:w-[90px]">
                  {formatShortDate(item.createdAt)}
                </div>

                <button
                  type="button"
                  onClick={() => handleDelete(item)}
                  disabled={deletingId === item.id}
                  className="cf-chip min-h-[38px] px-4 cursor-pointer hover:bg-[#fef2f2] hover:text-[#dc2626] hover:border-[#fecaca] transition-colors self-start sm:self-auto"
                >
                  {deletingId === item.id ? "Deleting..." : "Delete"}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
