"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertTriangle, Download, Pencil, Trash2 } from "lucide-react";
import { apiFetch, openAuthenticatedBackendUrl } from "@/lib/api";
import type { SerializedClip } from "@/lib/serializers";

function formatDurationClock(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, "0")}`;
}

export function ClipCard({
  clip,
  onDeleted,
}: {
  clip: SerializedClip;
  onDeleted?: (clipId: string) => void;
}) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    if (!window.confirm(`Delete "${clip.title}" from ClipForge & Cloudinary?`)) {
      return;
    }
    setDeleting(true);
    try {
      const res = await apiFetch(`/api/clips/${clip.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Failed to delete Short.");
      }
      if (onDeleted) {
        onDeleted(clip.id);
      } else {
        router.refresh();
      }
    } catch (err) {
      window.alert(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="flex flex-col">
      {/* 9:16 Vertical Preview Frame */}
      <div className="relative aspect-[9/16] w-full rounded-[16px] border-[3px] border-[#111111] bg-[#111111] overflow-hidden">
        <span className="absolute top-2.5 left-2.5 z-10 bg-[#111111]/90 text-white text-[12px] font-bold px-2.5 py-0.5 rounded-full">
          {clip.score}
        </span>

        {clip.safeAreaWarning && (
          <span
            title={clip.safeAreaWarning}
            className="absolute top-2.5 right-2.5 z-10 bg-[#dc2626] text-white text-[11px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1"
          >
            <AlertTriangle className="w-3 h-3" />
            Safe area
          </span>
        )}

        {clip.cloudinary?.secureUrl ? (
          <video
            src={clip.cloudinary.secureUrl}
            poster={clip.thumbnailUrl}
            controls
            playsInline
            preload="metadata"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-[#EDE9FE] flex items-center justify-center p-4 text-center text-[13px] font-semibold text-[#52525b]">
            {clip.status === "rendering"
              ? "Rendering Short..."
              : clip.status === "failed"
              ? "Render failed"
              : "Queued"}
          </div>
        )}
      </div>

      {/* Info & Actions */}
      <div className="mt-2.5">
        <div
          className="font-bold text-[15px] text-[#111111] truncate"
          title={clip.title}
        >
          {clip.title}
        </div>
        <div className="mt-0.5 text-[13px] text-[#52525b]">
          {clip.category} · {formatDurationClock(clip.duration)}
        </div>
        <div className="mt-2.5 flex flex-nowrap items-center gap-1.5 md:gap-1.5">
          <Link
            href={`/clips/${clip.id}/edit`}
            aria-label="Edit Short"
            title="Edit"
            className="inline-flex items-center justify-center gap-1 rounded-full border border-[#d4d4d8] bg-white text-[#111111] w-9 h-9 md:w-auto md:h-auto md:min-h-[34px] md:px-2.5 md:py-1 text-[12px] font-medium hover:bg-[#f4f4f5] transition-colors shrink-0"
          >
            <Pencil className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden md:inline">Edit</span>
          </Link>
          {clip.cloudinary?.secureUrl && (
            <button
              type="button"
              onClick={() =>
                void openAuthenticatedBackendUrl(`/api/clips/${clip.id}/download`)
              }
              aria-label="Download Short"
              title="Download"
              className="inline-flex items-center justify-center gap-1 rounded-full border border-[#d4d4d8] bg-white text-[#111111] w-9 h-9 md:w-auto md:h-auto md:min-h-[34px] md:px-2.5 md:py-1 text-[12px] font-medium hover:bg-[#f4f4f5] transition-colors cursor-pointer shrink-0"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">Download</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            aria-label="Delete Short"
            title="Delete"
            className="inline-flex items-center justify-center gap-1 rounded-full border border-[#fecaca] bg-white text-[#dc2626] w-9 h-9 md:w-auto md:h-auto md:min-h-[34px] md:px-2.5 md:py-1 text-[12px] font-medium hover:bg-[#fef2f2] transition-colors cursor-pointer disabled:opacity-50 shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden md:inline">
              {deleting ? "..." : "Delete"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
