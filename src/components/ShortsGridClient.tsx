"use client";

import Link from "next/link";
import { useState } from "react";
import { ClipCard } from "@/components/ClipCard";
import { openAuthenticatedBackendUrl } from "@/lib/api";
import type { SerializedClip } from "@/lib/serializers";
import { cn } from "@/lib/utils";

export function ShortsGridClient({
  title,
  subtitle,
  clips,
  zipHref,
}: {
  title: string;
  subtitle: string;
  clips: SerializedClip[];
  zipHref: string;
}) {
  const [items, setItems] = useState<SerializedClip[]>(clips);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  const categoryCounts = new Map<string, number>();
  for (const c of items) {
    categoryCounts.set(c.category, (categoryCounts.get(c.category) ?? 0) + 1);
  }
  const categories = Array.from(categoryCounts.entries()).sort(
    (a, b) => b[1] - a[1]
  );

  const visibleClips =
    selectedCategory === "All"
      ? items
      : items.filter((c) => c.category === selectedCategory);

  const effectiveSubtitle =
    items.length === clips.length
      ? subtitle
      : `${items.length} vertical Short${
          items.length === 1 ? "" : "s"
        } ready to edit, download, or publish.`;

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-5">
        <div>
          <h1 className="text-[28px] md:text-[32px] font-extrabold tracking-tight text-[#111111]">
            {title}
          </h1>
          <p className="mt-1 text-[15px] text-[#52525b]">{effectiveSubtitle}</p>
        </div>

        {items.length > 0 && (
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => void openAuthenticatedBackendUrl(zipHref)}
              className="cf-btn-secondary min-h-[44px] cursor-pointer"
            >
              Download ZIP
            </button>
            <Link href="/youtube" className="cf-btn-primary min-h-[44px]">
              Publish selected
            </Link>
          </div>
        )}
      </div>

      {/* Category Filter Chips (horizontally scrollable on mobile) */}
      {items.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-5">
          <button
            type="button"
            onClick={() => setSelectedCategory("All")}
            className={cn(
              "cf-chip cursor-pointer shrink-0",
              selectedCategory === "All" && "cf-chip-active"
            )}
          >
            All {items.length}
          </button>
          {categories.map(([cat, count]) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                "cf-chip cursor-pointer shrink-0",
                selectedCategory === cat && "cf-chip-active"
              )}
            >
              {cat} ({count})
            </button>
          ))}
        </div>
      )}

      {/* Grid or Empty State */}
      {visibleClips.length === 0 ? (
        <div className="cf-card text-[15px] text-[#52525b]">
          <p>No Shorts generated yet.</p>
          <Link
            href="/projects/new"
            className="cf-btn-primary mt-4 min-h-[44px]"
          >
            New project
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-5">
            {visibleClips.map((clip) => (
              <ClipCard
                key={clip.id}
                clip={clip}
                onDeleted={(deletedId) => {
                  setItems((prev) => prev.filter((item) => item.id !== deletedId));
                }}
              />
            ))}
          </div>

          {/* Mobile action row matching mobile-04-shorts.png */}
          <div className="mt-6 flex md:hidden gap-3">
            <button
              type="button"
              onClick={() => void openAuthenticatedBackendUrl(zipHref)}
              className="cf-btn-secondary flex-1 min-h-[44px] cursor-pointer"
            >
              Download ZIP
            </button>
            <Link href="/youtube" className="cf-btn-primary flex-1 min-h-[44px]">
              Publish
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
