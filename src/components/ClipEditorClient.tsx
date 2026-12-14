"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, ArrowLeft, Download, Save, Trash2 } from "lucide-react";
import { apiFetch, openAuthenticatedBackendUrl } from "@/lib/api";
import type {
  SerializedClip,
  SerializedProject,
  SerializedSourceVideo,
  SerializedTranscript,
} from "@/lib/serializers";
import type { CaptionTemplate } from "@/types/db";
import { cn } from "@/lib/utils";

const TEMPLATE_OPTIONS: Array<{
  id: CaptionTemplate;
  label: string;
  activeBg: string;
  textColor: string;
  uppercase: boolean;
}> = [
  {
    id: "bold-viral",
    label: "Bold Viral",
    activeBg: "bg-[#6D4AFF] text-white",
    textColor: "text-white",
    uppercase: true,
  },
  {
    id: "minimal-white",
    label: "Minimal",
    activeBg: "bg-[#52525b] text-white",
    textColor: "text-white",
    uppercase: false,
  },
  {
    id: "gaming",
    label: "Gaming",
    activeBg: "bg-[#7c3aed] text-white",
    textColor: "text-white",
    uppercase: true,
  },
  {
    id: "podcast",
    label: "Podcast",
    activeBg: "bg-[#111111] text-white",
    textColor: "text-[#111111]",
    uppercase: false,
  },
  {
    id: "cinematic",
    label: "Cinematic",
    activeBg: "bg-[#b45309] text-white",
    textColor: "text-white",
    uppercase: false,
  },
];

export function ClipEditorClient({
  initialClip,
  project,
  sourceVideo,
  transcript,
  initialActiveJobId,
}: {
  initialClip: SerializedClip;
  project: SerializedProject | null;
  sourceVideo: SerializedSourceVideo | null;
  transcript: SerializedTranscript | null;
  initialActiveJobId: string | null;
}) {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [clip, setClip] = useState<SerializedClip>(initialClip);
  const [title, setTitle] = useState(initialClip.title);
  const [description, setDescription] = useState(initialClip.description);
  const [hashtagsText, setHashtagsText] = useState(
    initialClip.hashtags.join(" ")
  );
  const [start, setStart] = useState(initialClip.start);
  const [end, setEnd] = useState(initialClip.end);
  const [template, setTemplate] = useState<CaptionTemplate>(
    initialClip.captionTemplate
  );
  const [snapToWords, setSnapToWords] = useState(true);

  const [currentTime, setCurrentTime] = useState(0);
  const [saving, setSaving] = useState(false);
  const [rerenderJobId, setRerenderJobId] = useState<string | null>(
    initialActiveJobId
  );
  const [jobProgress, setJobProgress] = useState(0);
  const [jobStep, setJobStep] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const maxSourceDuration = useMemo(() => {
    const fromSource = sourceVideo?.cloudinary?.duration || 0;
    const fromWords =
      transcript?.words?.length
        ? transcript.words[transcript.words.length - 1].end
        : 0;
    return Math.max(clip.end, fromSource, fromWords, 30);
  }, [sourceVideo, transcript, clip.end]);

  // Poll active re-render job
  useEffect(() => {
    if (!rerenderJobId) return;
    let cancelled = false;
    const timer = setInterval(async () => {
      try {
        const res = await apiFetch(`/api/jobs/${rerenderJobId}`);
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        setJobProgress(data.job.progress || 0);
        setJobStep(data.job.step || "Re-rendering...");

        if (data.job.status === "completed") {
          setRerenderJobId(null);
          const clipRes = await apiFetch(`/api/clips/${clip.id}`);
          if (clipRes.ok) {
            const clipData = await clipRes.json();
            setClip(clipData.clip);
            setStart(clipData.clip.start);
            setEnd(clipData.clip.end);
            setSavedNote("Re-rendered and uploaded to Cloudinary.");
          }
        } else if (data.job.status === "failed" || data.job.status === "cancelled") {
          setRerenderJobId(null);
          setError(data.job.error || "Re-render failed.");
        }
      } catch {}
    }, 2000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [rerenderJobId, clip.id]);

  // Live HTML caption overlay synced to video playback
  const activeOverlayWords = useMemo(() => {
    if (!transcript?.words?.length) return [];
    const absTime = start + currentTime;
    const inClip = transcript.words.filter(
      (w) => w.end >= start && w.start <= end
    );
    if (inClip.length === 0) return [];
    let activeIdx = inClip.findIndex(
      (w) => absTime >= w.start && absTime <= w.end
    );
    if (activeIdx < 0) {
      activeIdx = inClip.findIndex((w) => w.start >= absTime);
      if (activeIdx < 0) activeIdx = inClip.length - 1;
    }
    const windowStart = Math.floor(activeIdx / 3) * 3;
    return inClip.slice(windowStart, windowStart + 3).map((w) => ({
      ...w,
      isActive: absTime >= w.start && absTime <= w.end,
    }));
  }, [transcript, start, end, currentTime]);

  const contextWords = useMemo(() => {
    if (!transcript?.words?.length) return [];
    return transcript.words.filter(
      (w) => w.end >= Math.max(0, start - 10) && w.start <= end + 10
    );
  }, [transcript, start, end]);

  function handleStartChange(val: number) {
    let next = Math.max(0, Math.min(val, end - 3));
    if (end - next > 60) next = end - 60;
    if (snapToWords && transcript?.words?.length) {
      let best = transcript.words[0];
      let dist = Math.abs(best.start - next);
      for (const w of transcript.words) {
        const d = Math.abs(w.start - next);
        if (d < dist) {
          dist = d;
          best = w;
        }
      }
      if (best.start <= end - 3 && end - best.start <= 60) {
        next = best.start;
      }
    }
    setStart(Math.round(next * 10) / 10);
  }

  function handleEndChange(val: number) {
    let next = Math.min(maxSourceDuration, Math.max(val, start + 3));
    if (next - start > 60) next = start + 60;
    if (snapToWords && transcript?.words?.length) {
      let best = transcript.words[0];
      let dist = Math.abs(best.end - next);
      for (const w of transcript.words) {
        const d = Math.abs(w.end - next);
        if (d < dist) {
          dist = d;
          best = w;
        }
      }
      if (best.end >= start + 3 && best.end - start <= 60) {
        next = best.end;
      }
    }
    setEnd(Math.round(next * 10) / 10);
  }

  function parseHashtags(): string[] {
    return hashtagsText
      .split(/[\s,]+/)
      .map((s) => s.trim().replace(/^#+/, ""))
      .filter(Boolean)
      .map((s) => `#${s}`);
  }

  async function handleSaveMetadata() {
    setSaving(true);
    setError(null);
    setSavedNote(null);
    try {
      const res = await apiFetch(`/api/clips/${clip.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          hashtags: parseHashtags(),
          start,
          end,
          captionTemplate: template,
          snapToWords,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Save failed");
      setClip(data.clip);
      setStart(data.clip.start);
      setEnd(data.clip.end);
      setSavedNote("Changes saved.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleRerender() {
    setError(null);
    setSavedNote(null);
    setJobProgress(5);
    setJobStep("Queueing re-render...");
    try {
      const res = await apiFetch(`/api/clips/${clip.id}/render`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          hashtags: parseHashtags(),
          start,
          end,
          captionTemplate: template,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not start re-render");
      setRerenderJobId(data.job.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Re-render failed");
    }
  }

  async function handleDeleteClip() {
    setDeleting(true);
    try {
      const res = await apiFetch(`/api/clips/${clip.id}`, { method: "DELETE" });
      if (res.ok) {
        router.push(project ? `/projects/${project.id}` : "/shorts");
        router.refresh();
      }
    } finally {
      setDeleting(false);
    }
  }

  const tplMeta =
    TEMPLATE_OPTIONS.find((t) => t.id === template) ?? TEMPLATE_OPTIONS[0];
  const duration = Math.round((end - start) * 10) / 10;

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[13px] text-[#52525b] mb-1">
            <Link
              href={project ? `/projects/${project.id}` : "/shorts"}
              className="inline-flex items-center gap-1 hover:text-[#111111]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{project ? project.title : "Generated Shorts"}</span>
            </Link>
          </div>
          <h1 className="text-[24px] md:text-[32px] font-extrabold tracking-tight text-[#111111] truncate">
            Edit: {clip.title}
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {clip.cloudinary?.secureUrl && (
            <button
              type="button"
              onClick={() =>
                void openAuthenticatedBackendUrl(`/api/clips/${clip.id}/download`)
              }
              className="cf-btn-secondary min-h-[40px] py-2 px-4 text-[14px] cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleDeleteClip}
            disabled={deleting}
            className="cf-btn-secondary min-h-[40px] py-2 px-4 text-[14px] text-[#dc2626] cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>{deleting ? "Deleting..." : "Delete"}</span>
          </button>
        </div>
      </div>

      {clip.safeAreaWarning && (
        <div className="mb-5 cf-card border-[#fecaca] bg-[#fef2f2] text-[#991b1b] text-[14px] flex items-center gap-2.5 py-3">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{clip.safeAreaWarning}</span>
        </div>
      )}

      {/* 3-Column Editor Grid (matching desktop-04-clip-editor.png & mobile-05-editor.png) */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_270px_1fr] gap-5 items-start">
        {/* Left: Transcript */}
        <section className="cf-card order-3 lg:order-1">
          <h2 className="text-[16px] font-bold mb-3">Transcript</h2>
          {contextWords.length === 0 ? (
            <p className="text-[14px] text-[#52525b]">
              No transcript words available for this range.
            </p>
          ) : (
            <div className="text-[14px] leading-[1.8] text-[#111111] flex flex-wrap gap-x-1.5 gap-y-0.5">
              {contextWords.map((w, idx) => {
                const inside = w.end > start && w.start < end;
                return (
                  <button
                    key={`${w.start}-${idx}`}
                    type="button"
                    onClick={() => handleStartChange(w.start)}
                    title={`Click to start at ${w.start.toFixed(1)}s`}
                    className={cn(
                      "rounded px-1 transition-colors cursor-pointer",
                      inside
                        ? "bg-[#EDE9FE] text-[#111111] font-medium"
                        : "text-[#52525b] hover:bg-[#f4f4f5]"
                    )}
                  >
                    {w.word}
                  </button>
                );
              })}
            </div>
          )}
          <p className="mt-3 text-[12px] text-[#52525b]">
            Tip: Click any word to snap the clip start time.
          </p>
        </section>

        {/* Center: Vertical 9:16 Preview + Live Caption Overlay */}
        <section className="order-1 lg:order-2 flex flex-col items-center">
          <div className="relative aspect-[9/16] w-full max-w-[260px] rounded-[20px] border-[5px] border-[#111111] bg-[#111111] overflow-hidden shadow-sm">
            <span className="absolute top-3 left-3 z-20 bg-[#111111]/90 text-white text-[12px] font-bold px-2.5 py-0.5 rounded-full">
              {clip.score}
            </span>

            {clip.cloudinary?.secureUrl ? (
              <video
                ref={videoRef}
                key={clip.cloudinary.secureUrl}
                src={clip.cloudinary.secureUrl}
                poster={clip.thumbnailUrl}
                controls
                playsInline
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-[#EDE9FE]" />
            )}

            {/* Live Caption Preview Overlay when previewing unsaved template/trim edits */}
            {activeOverlayWords.length > 0 &&
              (template !== clip.captionTemplate ||
                start !== clip.start ||
                end !== clip.end) && (
              <div className="pointer-events-none absolute left-3 right-3 top-[58%] text-center z-10">
                <span className="inline-block px-2 py-1 rounded-md bg-black/45 backdrop-blur-[1px] font-extrabold text-[14px] leading-snug">
                  {activeOverlayWords.map((w, idx) => {
                    const txt = tplMeta.uppercase ? w.word.toUpperCase() : w.word;
                    return (
                      <span
                        key={`${w.start}-${idx}`}
                        className={cn(
                          "inline-block mx-0.5 px-1 rounded-[4px]",
                          w.isActive ? tplMeta.activeBg : tplMeta.textColor
                        )}
                      >
                        {txt}
                      </span>
                    );
                  })}
                </span>
              </div>
            )}
          </div>
        </section>

        {/* Right: Trim, Caption Style, Title & Re-render */}
        <section className="cf-card order-2 lg:order-3 flex flex-col gap-4">
          {/* Trim sliders */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[14px] font-bold">Trim</span>
              <label className="inline-flex items-center gap-1.5 text-[12px] text-[#52525b] cursor-pointer">
                <input
                  type="checkbox"
                  checked={snapToWords}
                  onChange={(e) => setSnapToWords(e.target.checked)}
                  className="accent-[#6D4AFF]"
                />
                Snap to words
              </label>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[12px] text-[#52525b] w-10">Start</span>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, maxSourceDuration - 3)}
                  step={0.1}
                  value={start}
                  onChange={(e) => handleStartChange(Number(e.target.value))}
                  aria-label="Trim start"
                  className="flex-1 accent-[#6D4AFF]"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[12px] text-[#52525b] w-10">End</span>
                <input
                  type="range"
                  min={3}
                  max={maxSourceDuration}
                  step={0.1}
                  value={end}
                  onChange={(e) => handleEndChange(Number(e.target.value))}
                  aria-label="Trim end"
                  className="flex-1 accent-[#6D4AFF]"
                />
              </div>
            </div>

            <div className="mt-1.5 text-[13px] text-[#52525b]">
              {start.toFixed(1)}s to {end.toFixed(1)}s ({duration.toFixed(1)}s)
            </div>
          </div>

          {/* Caption Style */}
          <div>
            <div className="text-[14px] font-bold mb-2">Caption style</div>
            <div className="flex flex-wrap gap-2">
              {TEMPLATE_OPTIONS.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setTemplate(tpl.id)}
                  className={cn(
                    "cf-chip cursor-pointer text-[13px]",
                    template === tpl.id && "cf-chip-active"
                  )}
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>

          {/* Title */}
          <div>
            <label
              htmlFor="clip-title"
              className="block text-[14px] font-bold mb-1.5"
            >
              Title
            </label>
            <input
              id="clip-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full min-h-[42px] px-3.5 py-2 border border-[#d4d4d8] rounded-[10px] text-[14px] bg-white"
            />
          </div>

          {/* Description & Hashtags */}
          <div>
            <label
              htmlFor="clip-desc"
              className="block text-[13px] font-semibold text-[#52525b] mb-1"
            >
              Description
            </label>
            <textarea
              id="clip-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2 border border-[#d4d4d8] rounded-[10px] text-[13px] bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="clip-tags"
              className="block text-[13px] font-semibold text-[#52525b] mb-1"
            >
              Hashtags
            </label>
            <input
              id="clip-tags"
              type="text"
              value={hashtagsText}
              onChange={(e) => setHashtagsText(e.target.value)}
              className="w-full min-h-[38px] px-3.5 py-2 border border-[#d4d4d8] rounded-[10px] text-[13px] bg-white"
            />
          </div>

          {error && (
            <p className="text-[13px] font-medium text-[#dc2626]">{error}</p>
          )}
          {savedNote && (
            <p className="text-[13px] font-medium text-[#16a34a]">
              {savedNote}
            </p>
          )}

          {rerenderJobId && (
            <div className="text-[13px] text-[#52525b]">
              <div className="w-full h-2 rounded-full bg-[#e4e4e7] overflow-hidden mb-1.5">
                <div
                  className="h-full bg-[#6D4AFF] transition-all"
                  style={{ width: `${Math.max(5, jobProgress)}%` }}
                />
              </div>
              <span>
                {jobStep} ({jobProgress}%)
              </span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleRerender}
              disabled={Boolean(rerenderJobId)}
              className="flex-1 min-h-[44px] rounded-full bg-[#6D4AFF] text-white font-semibold text-[15px] hover:bg-[#5b38f5] transition-colors cursor-pointer disabled:opacity-50"
            >
              {rerenderJobId ? "Re-rendering..." : "Re-render"}
            </button>
            <button
              type="button"
              onClick={handleSaveMetadata}
              disabled={saving}
              className="cf-btn-secondary min-h-[44px] px-5 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? "Saving..." : "Save"}</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
