"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { CheckCircle2, Film, ImagePlus, Trash2, UploadCloud, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import {
  uploadThumbnailToCloudinary,
  uploadVideoSource,
  validateImageFile,
  validateVideoFile,
  type UploadProgressInfo,
} from "@/lib/browserUpload";
import type {
  CaptionTemplate,
  CloudinaryAssetMeta,
  CustomThumbnailMeta,
  ProjectMode,
  VideoLayoutMode,
} from "@/types/db";
import { cn } from "@/lib/utils";

const CAPTION_TEMPLATES: Array<{
  id: CaptionTemplate;
  name: string;
  bg: string;
  text: string;
  pill: string;
}> = [
  {
    id: "bold-viral",
    name: "Bold Viral",
    bg: "bg-[#111111]",
    text: "text-white",
    pill: "bg-[#6D4AFF] text-white",
  },
  {
    id: "minimal-white",
    name: "Minimal White",
    bg: "bg-[#3f3f46]",
    text: "text-white",
    pill: "bg-[#52525b] text-white",
  },
  {
    id: "gaming",
    name: "Gaming",
    bg: "bg-[#1e1b4b]",
    text: "text-white",
    pill: "bg-[#7c3aed] text-white",
  },
  {
    id: "podcast",
    name: "Podcast",
    bg: "bg-[#e4e4e7]",
    text: "text-[#111111]",
    pill: "bg-[#111111] text-white",
  },
  {
    id: "cinematic",
    name: "Cinematic",
    bg: "bg-[#3f3f46]",
    text: "text-white",
    pill: "bg-[#b45309] text-white",
  },
];

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const val = bytes / Math.pow(1024, idx);
  return `${val >= 10 || idx === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[idx]}`;
}

function formatDuration(sec: number): string {
  if (!sec || sec <= 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

interface UploadedState {
  projectId: string;
  sourceVideoId: string;
  storageMode: "cloudinary" | "temp";
  originalFilename: string;
  cloudinary: CloudinaryAssetMeta;
}

export function NewProjectClient({
  maxVideoSizeMb,
  defaultDuration,
  defaultMaxAutoClips,
  defaultLanguage,
  defaultCaptionTemplate,
}: {
  maxVideoSizeMb: number;
  defaultDuration: number;
  defaultMaxAutoClips: number;
  defaultLanguage: string;
  defaultCaptionTemplate: CaptionTemplate;
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const thumbInputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [starting, setStarting] = useState(false);
  const [uploadingName, setUploadingName] = useState<string>("");
  const [progress, setProgress] = useState<UploadProgressInfo>({
    percent: 0,
    loadedBytes: 0,
    totalBytes: 0,
  });
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploaded, setUploaded] = useState<UploadedState | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Optional custom thumbnail image upload
  const [thumbUploading, setThumbUploading] = useState(false);
  const [thumbError, setThumbError] = useState<string | null>(null);
  const [customThumb, setCustomThumb] = useState<CustomThumbnailMeta | null>(null);

  // YouTube link preview (oEmbed only - never downloads)
  const [ytUrl, setYtUrl] = useState("");
  const [ytLoading, setYtLoading] = useState(false);
  const [ytError, setYtError] = useState<string | null>(null);
  const [ytMeta, setYtMeta] = useState<{
    title: string;
    thumbnail: string;
    url: string;
  } | null>(null);

  // Settings
  const [mode, setMode] = useState<ProjectMode>("auto");
  const [maxShorts, setMaxShorts] = useState<number>(defaultMaxAutoClips || 20);
  const [duration, setDuration] = useState<number>(defaultDuration || 30);
  const [language, setLanguage] = useState<string>(defaultLanguage || "auto");
  const [captionTemplate, setCaptionTemplate] = useState<CaptionTemplate>(
    defaultCaptionTemplate || "bold-viral"
  );
  const [layoutMode, setLayoutMode] = useState<VideoLayoutMode>("smart-portrait");
  const [permissionConfirmed, setPermissionConfirmed] = useState(false);

  async function handleFileSelected(file: File) {
    void maxVideoSizeMb;
    const err = validateVideoFile(file);
    if (err) {
      setUploadError(err);
      return;
    }

    setUploadError(null);
    setUploading(true);
    setUploadingName(file.name);
    setProgress({ percent: 0, loadedBytes: 0, totalBytes: file.size });

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const uploadRes = await uploadVideoSource({
        file,
        signal: controller.signal,
        onProgress: (info) => setProgress(info),
      });

      // Persist project + sourceVideo metadata in MongoDB
      const saveRes = await apiFetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          requestedCount: mode === "fixed" ? maxShorts : defaultMaxAutoClips,
          maxClips: maxShorts,
          clipDuration: duration,
          language,
          captionTemplate,
          layoutMode,
          ...(customThumb ? { customThumbnail: customThumb } : {}),
          permissionConfirmed,
          sourceVideo: {
            originalFilename: file.name,
            storageMode: uploadRes.storageMode,
            ...(uploadRes.tempUploadId
              ? { tempUploadId: uploadRes.tempUploadId }
              : {}),
            ...(uploadRes.localTempPath
              ? { localTempPath: uploadRes.localTempPath }
              : {}),
            cloudinary: uploadRes.cloudinary,
            ...(ytMeta ? { youtubeMeta: ytMeta } : {}),
          },
        }),
      });

      const saved = await saveRes.json().catch(() => ({}));
      if (!saveRes.ok) {
        throw new Error(saved.error || "Failed to save video metadata to MongoDB.");
      }

      setUploaded({
        projectId: saved.projectId,
        sourceVideoId: saved.sourceVideoId,
        storageMode: uploadRes.storageMode,
        originalFilename: file.name,
        cloudinary: uploadRes.cloudinary,
      });
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setUploading(false);
      abortRef.current = null;
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  function handleCancelUpload() {
    abortRef.current?.abort();
  }

  async function handleRemoveUploaded() {
    if (!uploaded) return;
    setDeleting(true);
    setUploadError(null);
    try {
      const res = await apiFetch("/api/storage", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: uploaded.sourceVideoId,
          kind: "original",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete video.");
      }
      setUploaded(null);
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : "Delete failed.");
    } finally {
      setDeleting(false);
    }
  }

  async function handleCheckYouTubeLink() {
    if (!ytUrl.trim()) return;
    setYtLoading(true);
    setYtError(null);
    setYtMeta(null);
    try {
      const res = await apiFetch("/api/youtube-meta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: ytUrl.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setYtError(data.error || "Could not check link.");
        return;
      }
      setYtMeta({
        title: data.title,
        thumbnail: data.thumbnail,
        url: data.url,
      });
    } catch {
      setYtError("Network error while checking YouTube link.");
    } finally {
      setYtLoading(false);
    }
  }

  async function handleThumbnailSelected(file: File) {
    const err = validateImageFile(file);
    if (err) {
      setThumbError(err);
      return;
    }
    setThumbError(null);
    setThumbUploading(true);
    try {
      const meta = await uploadThumbnailToCloudinary({ file });
      setCustomThumb(meta);
    } catch (e) {
      setThumbError(
        e instanceof Error ? e.message : "Failed to upload thumbnail image."
      );
    } finally {
      setThumbUploading(false);
      if (thumbInputRef.current) thumbInputRef.current.value = "";
    }
  }

  async function handleGenerateShorts() {
    if (!uploaded || !permissionConfirmed) return;
    setStarting(true);
    setUploadError(null);
    try {
      const res = await apiFetch(`/api/projects/${uploaded.projectId}/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          requestedCount: mode === "fixed" ? maxShorts : defaultMaxAutoClips,
          maxClips: maxShorts,
          clipDuration: duration,
          language,
          captionTemplate,
          layoutMode,
          ...(customThumb ? { customThumbnail: customThumb } : {}),
          permissionConfirmed: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Could not start job.");
      }
      router.push(`/projects/${uploaded.projectId}`);
      router.refresh();
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : "Failed to start job.");
      setStarting(false);
    }
  }

  const canGenerate = Boolean(uploaded && permissionConfirmed && !uploading && !starting);

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-[28px] md:text-[32px] font-extrabold tracking-tight text-[#111111]">
          New project
        </h1>
        <p className="mt-1 text-[15px] text-[#52525b]">
          Add a video, pick a caption style and press Generate.
        </p>
      </div>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-5 items-start">
        {/* Left column: Upload + YouTube link + Permission */}
        <div className="flex flex-col gap-5">
          {/* Upload area */}
          {!uploaded ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                if (!uploading) setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                if (uploading) return;
                const file = e.dataTransfer.files?.[0];
                if (file) void handleFileSelected(file);
              }}
              className={cn(
                "rounded-[16px] border-2 border-dashed p-6 md:p-8 text-center transition-colors",
                dragActive
                  ? "border-[#6D4AFF] bg-[#EDE9FE]/55"
                  : "border-[#c4b5fd] bg-[#faf9ff]"
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".mp4,.mov,.mkv,.webm,video/*"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFileSelected(file);
                }}
              />

              {uploading ? (
                <div className="max-w-[420px] mx-auto">
                  <div className="flex items-center justify-between text-[14px] font-semibold mb-2">
                    <span className="truncate pr-3 text-[#111111]">
                      {uploadingName}
                    </span>
                    <span className="text-[#6D4AFF] shrink-0">
                      {progress.percent}%
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-[#e4e4e7] overflow-hidden">
                    <div
                      className="h-full bg-[#6D4AFF] transition-all duration-150"
                      style={{ width: `${progress.percent}%` }}
                    />
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-[13px] text-[#52525b]">
                    <span>
                      {formatBytes(progress.loadedBytes)} /{" "}
                      {formatBytes(progress.totalBytes)}
                    </span>
                    <button
                      type="button"
                      onClick={handleCancelUpload}
                      className="inline-flex items-center gap-1 font-medium text-[#dc2626] hover:underline cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <UploadCloud className="w-7 h-7 mx-auto mb-2.5 text-[#6D4AFF]" />
                  <div className="text-[17px] font-bold text-[#111111]">
                    <span className="hidden md:inline">
                      Drag and drop your video
                    </span>
                    <span className="md:hidden">Tap to upload video</span>
                  </div>
                  <p className="mt-1 text-[13px] text-[#52525b]">
                    MP4, MOV, MKV, WEBM — any file size supported
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#71717a]">
                    Large videos (&gt;95 MB) are saved temporarily until Shorts are extracted
                  </p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="cf-btn-primary mt-4 min-h-[44px] cursor-pointer"
                  >
                    Choose file
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="cf-card">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-[10px] bg-[#EDE9FE] text-[#6D4AFF] flex items-center justify-center shrink-0">
                    <Film className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-[15px] text-[#111111] truncate">
                      {uploaded.originalFilename}
                    </div>
                    <div className="mt-0.5 text-[13px] text-[#52525b]">
                      {uploaded.cloudinary.format.toUpperCase()} •{" "}
                      {uploaded.cloudinary.width}×{uploaded.cloudinary.height} •{" "}
                      {formatDuration(uploaded.cloudinary.duration)} •{" "}
                      {formatBytes(uploaded.cloudinary.bytes)}
                    </div>
                    <div className="mt-1.5 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#16a34a]">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {uploaded.storageMode === "temp"
                          ? "Saved temporarily for processing (auto-cleaned after Shorts are ready)"
                          : "Saved to Cloudinary & MongoDB"}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleRemoveUploaded}
                  disabled={deleting}
                  className="cf-chip text-[13px] text-[#dc2626] border-[#fecaca] hover:bg-[#fef2f2] cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{deleting ? "Removing..." : "Remove"}</span>
                </button>
              </div>

              <video
                src={uploaded.cloudinary.secureUrl}
                controls
                preload="metadata"
                className="mt-4 w-full max-h-[220px] rounded-[12px] bg-black"
              />
            </div>
          )}

          {uploadError && (
            <p
              role="alert"
              className="text-[14px] font-medium text-[#dc2626] bg-[#fef2f2] border border-[#fecaca] rounded-[12px] px-4 py-3"
            >
              {uploadError}
            </p>
          )}

          {/* Optional Custom Thumbnail Upload */}
          <div className="cf-card p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[14px] font-bold text-[#111111]">
                  Thumbnail image <span className="font-normal text-[#71717a]">(optional)</span>
                </div>
                <p className="mt-0.5 text-[12px] text-[#52525b]">
                  JPG, PNG, or WebP up to 10 MB — shown in project &amp; YouTube publishing.
                </p>
              </div>
              <input
                ref={thumbInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleThumbnailSelected(file);
                }}
              />
              {!customThumb ? (
                <button
                  type="button"
                  onClick={() => thumbInputRef.current?.click()}
                  disabled={thumbUploading}
                  className="cf-chip min-h-[38px] px-3.5 text-[13px] font-semibold cursor-pointer shrink-0 disabled:opacity-50"
                >
                  <ImagePlus className="w-4 h-4 text-[#6D4AFF]" />
                  <span>{thumbUploading ? "Uploading..." : "Upload thumbnail"}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setCustomThumb(null)}
                  className="cf-chip min-h-[38px] px-3 text-[13px] text-[#dc2626] border-[#fecaca] hover:bg-[#fef2f2] cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </div>

            {thumbError && (
              <p className="mt-2 text-[13px] text-[#dc2626]">{thumbError}</p>
            )}

            {customThumb && (
              <div className="mt-3 flex items-center gap-3 rounded-xl border border-[#e4e4e7] bg-[#fafafa] p-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={customThumb.secureUrl}
                  alt="Custom thumbnail preview"
                  className="w-16 h-16 rounded-lg object-cover border border-[#e4e4e7] shrink-0"
                />
                <div className="min-w-0 text-[12px] text-[#52525b]">
                  <div className="font-semibold text-[#111111]">
                    Custom thumbnail uploaded
                  </div>
                  <div>{formatBytes(customThumb.bytes)}</div>
                </div>
              </div>
            )}
          </div>

          {/* YouTube link check (oEmbed preview only) */}
          <div>
            <label
              htmlFor="yt-link"
              className="block text-[14px] font-bold text-[#111111]"
            >
              Or paste a YouTube link
            </label>
            <div className="mt-2 flex flex-col sm:flex-row gap-2.5">
              <input
                id="yt-link"
                type="url"
                value={ytUrl}
                onChange={(e) => setYtUrl(e.target.value)}
                placeholder="https://youtube.com/watch?v=..."
                className="flex-1 min-h-[44px] px-3.5 py-2.5 border border-[#d4d4d8] rounded-[12px] text-[14px] bg-white focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]"
              />
              <button
                type="button"
                onClick={handleCheckYouTubeLink}
                disabled={ytLoading || !ytUrl.trim()}
                className="cf-btn-secondary min-h-[44px] px-5 cursor-pointer disabled:opacity-50"
              >
                {ytLoading ? "Checking..." : "Check link"}
              </button>
            </div>

            {ytError && (
              <p className="mt-2 text-[13px] text-[#dc2626]">{ytError}</p>
            )}

            {ytMeta && (
              <div className="cf-card mt-3 flex gap-3.5 items-start p-4">
                {ytMeta.thumbnail && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={ytMeta.thumbnail}
                    alt={ytMeta.title}
                    className="w-24 h-14 object-cover rounded-[8px] shrink-0 bg-[#e4e4e7]"
                  />
                )}
                <div className="min-w-0">
                  <div className="font-bold text-[14px] text-[#111111]">
                    {ytMeta.title}
                  </div>
                  <p className="mt-1 text-[13px] text-[#52525b] leading-snug">
                    YouTube does not allow downloading from links. Download your
                    own video from YouTube Studio, then upload the file above.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Permission checkbox */}
          <label className="flex items-start gap-2.5 text-[14px] text-[#111111] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={permissionConfirmed}
              onChange={(e) => setPermissionConfirmed(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-[#6D4AFF] rounded cursor-pointer"
            />
            <span>I own this video or have permission to edit it.</span>
          </label>
        </div>

        {/* Right column: Settings card */}
        <div className="cf-card flex flex-col gap-5">
          <div>
            <div className="text-[14px] font-bold mb-2">Mode</div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setMode("auto")}
                className={cn(
                  "cf-chip cursor-pointer",
                  mode === "auto" && "cf-chip-active"
                )}
              >
                Auto detect all
              </button>
              <button
                type="button"
                onClick={() => setMode("fixed")}
                className={cn(
                  "cf-chip cursor-pointer",
                  mode === "fixed" && "cf-chip-active"
                )}
              >
                Fixed count
              </button>
            </div>
          </div>

          <div>
            <div className="text-[14px] font-bold mb-2">
              {mode === "auto" ? "Max Shorts" : "Shorts count"}
            </div>
            <div className="flex flex-wrap gap-2">
              {[20, 10, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setMaxShorts(n)}
                  className={cn(
                    "cf-chip cursor-pointer",
                    maxShorts === n && "cf-chip-active"
                  )}
                >
                  {n}
                </button>
              ))}
              <input
                type="number"
                min={1}
                max={50}
                aria-label="Custom Shorts count"
                value={maxShorts}
                onChange={(e) =>
                  setMaxShorts(Math.max(1, Math.min(50, Number(e.target.value) || 1)))
                }
                className="w-20 px-3 py-1.5 border border-[#d4d4d8] rounded-full text-[14px] text-center"
              />
            </div>
          </div>

          <div>
            <div className="text-[14px] font-bold mb-2">Duration</div>
            <div className="flex flex-wrap gap-2">
              {[30, 15, 45, 60].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setDuration(sec)}
                  className={cn(
                    "cf-chip cursor-pointer",
                    duration === sec && "cf-chip-active"
                  )}
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-[14px] font-bold mb-2">Language</div>
            <div className="flex flex-wrap gap-2">
              {[
                { id: "auto", label: "Auto" },
                { id: "en", label: "English" },
                { id: "hi", label: "Hindi" },
                { id: "hinglish", label: "Hinglish" },
              ].map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => setLanguage(lang.id)}
                  className={cn(
                    "cf-chip cursor-pointer",
                    language === lang.id && "cf-chip-active"
                  )}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-[14px] font-bold mb-2">Short framing</div>
            <div className="flex flex-wrap gap-2">
              {[
                { id: "smart-portrait" as const, label: "Smart Follow 9:16 (No Blur)" },
                { id: "clean-fit" as const, label: "Fit (No Blur)" },
                { id: "crop-fill" as const, label: "Zoom Fill 9:16" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLayoutMode(opt.id)}
                  className={cn(
                    "cf-chip cursor-pointer",
                    layoutMode === opt.id && "cf-chip-active"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Caption style picker */}
      <div className="cf-card mt-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-[16px] font-bold">Caption style</h2>
          <div className="hidden sm:flex items-center gap-2">
            <span className="cf-chip text-[12px] py-1 px-3 text-[#52525b]">
              Position: safe lower area
            </span>
            <span className="cf-chip text-[12px] py-1 px-3 text-[#52525b]">
              Size: auto-fit
            </span>
          </div>
        </div>

        <div className="flex gap-3.5 overflow-x-auto pb-1 md:grid md:grid-cols-5 md:overflow-visible">
          {CAPTION_TEMPLATES.map((tpl) => {
            const selected = captionTemplate === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => setCaptionTemplate(tpl.id)}
                className="text-left min-w-[155px] md:min-w-0 shrink-0 cursor-pointer"
              >
                <div
                  className={cn(
                    "h-[104px] rounded-[14px] border-2 flex items-end justify-start p-3.5 font-extrabold text-[15px] transition-all",
                    tpl.bg,
                    tpl.text,
                    selected ? "border-[#6D4AFF] ring-2 ring-[#EDE9FE]" : "border-transparent"
                  )}
                >
                  <span>
                    THIS{" "}
                    <span className={cn("px-1.5 py-0.5 rounded-[5px]", tpl.pill)}>
                      WORKS
                    </span>
                  </span>
                </div>
                <div
                  className={cn(
                    "mt-2 text-[14px]",
                    selected ? "font-bold text-[#111111]" : "font-medium text-[#52525b]"
                  )}
                >
                  {tpl.name}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Generate row */}
      <div className="mt-5 flex flex-col sm:flex-row sm:items-center gap-3.5">
        <button
          type="button"
          onClick={handleGenerateShorts}
          disabled={!canGenerate}
          className="w-full sm:w-auto shrink-0 whitespace-nowrap min-h-[46px] px-7 py-3 rounded-full bg-[#6D4AFF] text-white font-semibold text-[15px] hover:bg-[#5b38f5] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
        >
          {starting ? "Starting..." : "Generate Shorts"}
        </button>
        <p className="text-[14px] text-[#52525b]">
          {uploading
            ? "Waiting for video upload to finish..."
            : !uploaded
            ? "Upload a video file above using Choose file to enable Generate Shorts (YouTube links cannot be downloaded)."
            : !permissionConfirmed
            ? "Tick the ownership/permission checkbox above to enable Generate Shorts."
            : "Starts automatically. Captions are fitted inside the safe area of every Short."}
        </p>
      </div>
    </div>
  );
}
