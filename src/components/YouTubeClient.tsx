"use client";

import Image from "next/image";
import Link from "next/link";
import { Check, ChevronDown, Sparkles } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { apiFetch, openAuthenticatedBackendUrl } from "@/lib/api";
import type {
  SerializedClip,
  SerializedPublishedVideo,
  SerializedYouTubeAccount,
} from "@/lib/serializers";
import type { YouTubePrivacyStatus } from "@/types/db";

interface YouTubeClientProps {
  initialAccount: SerializedYouTubeAccount;
  initialHistory: SerializedPublishedVideo[];
  readyClips: SerializedClip[];
  projectThumbnails?: Record<string, string>;
  initialNowMs: number;
  initialClipId?: string;
  callbackConnected?: boolean;
  callbackError?: string;
}

interface ScheduleSlotOption {
  value: string; // YYYY-MM-DDTHH:mm for datetime-local
  dayLabel: string; // Today / Tomorrow
  timeLabel: string; // e.g. 7:15 PM
  hint: string;
}

const DAILY_5_PEAK_SLOTS = [
  { hour: 9, minute: 30, timeLabel: "9:30 AM", hint: "Morning" },
  { hour: 13, minute: 15, timeLabel: "1:15 PM", hint: "Lunch break" },
  { hour: 16, minute: 30, timeLabel: "4:30 PM", hint: "Afternoon" },
  { hour: 19, minute: 15, timeLabel: "7:15 PM", hint: "Prime peak" },
  { hour: 21, minute: 45, timeLabel: "9:45 PM", hint: "Night / Global" },
] as const;

function toLocalDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function buildNext5ScheduleSlots(
  history: SerializedPublishedVideo[],
  nowMs: number
): ScheduleSlotOption[] {
  const scheduledTimestamps = history
    .map((h) => (h.publishAt ? new Date(h.publishAt).getTime() : NaN))
    .filter((t) => Number.isFinite(t));

  const slots: ScheduleSlotOption[] = [];
  const baseDate = new Date(nowMs);

  for (let dayOffset = 0; dayOffset <= 2 && slots.length < 5; dayOffset++) {
    for (const slot of DAILY_5_PEAK_SLOTS) {
      if (slots.length >= 5) break;
      const d = new Date(
        baseDate.getFullYear(),
        baseDate.getMonth(),
        baseDate.getDate() + dayOffset,
        slot.hour,
        slot.minute,
        0,
        0
      );
      if (d.getTime() < nowMs + 15 * 60_000) continue;

      const alreadyBooked = scheduledTimestamps.some(
        (ts) => Math.abs(ts - d.getTime()) < 45 * 60_000
      );
      if (alreadyBooked) continue;

      const dayLabel =
        dayOffset === 0
          ? "Today"
          : dayOffset === 1
          ? "Tomorrow"
          : d.toLocaleDateString("en-US", { weekday: "short" });

      slots.push({
        value: toLocalDateTimeInput(d),
        dayLabel,
        timeLabel: slot.timeLabel,
        hint: slot.hint,
      });
    }
  }
  return slots;
}

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDuration(sec: number): string {
  const whole = Math.max(0, Math.round(sec));
  const m = Math.floor(whole / 60);
  const s = whole % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function privacyLabel(privacy: YouTubePrivacyStatus): string {
  if (privacy === "public") return "Public";
  if (privacy === "unlisted") return "Unlisted";
  return "Private";
}

function statusPillClasses(statusText: string): string {
  const lower = statusText.toLowerCase();
  if (lower === "live") {
    return "bg-[#dcfce7] text-[#15803d] border-[#bbf7d0]";
  }
  if (lower === "scheduled") {
    return "bg-[#ede9fe] text-[#5b21b6] border-[#ddd6fe]";
  }
  if (lower.startsWith("rejected") || lower.startsWith("failed")) {
    return "bg-[#fee2e2] text-[#b91c1c] border-[#fecaca]";
  }
  return "bg-[#f4f4f5] text-[#27272a] border-[#e4e4e7]";
}

export function YouTubeClient({
  initialAccount,
  initialHistory,
  readyClips,
  projectThumbnails = {},
  initialNowMs,
  initialClipId,
  callbackConnected,
  callbackError,
}: YouTubeClientProps) {
  const [account, setAccount] = useState<SerializedYouTubeAccount>(initialAccount);
  const [history, setHistory] = useState<SerializedPublishedVideo[]>(initialHistory);

  const visibleHistory = useMemo(() => {
    if (!account.connected || !account.channelId) return [];
    return history.filter((item) => item.channelId === account.channelId);
  }, [account.connected, account.channelId, history]);

  const publishedClipIds = useMemo(
    () => new Set(visibleHistory.map((item) => item.clipId)),
    [visibleHistory]
  );

  const unpublishedClips = useMemo(
    () => readyClips.filter((c) => !publishedClipIds.has(c.id)),
    [readyClips, publishedClipIds]
  );

  const defaultClip = useMemo(() => {
    if (initialClipId) {
      const found = unpublishedClips.find((c) => c.id === initialClipId);
      if (found) return found;
    }
    return unpublishedClips[0];
  }, [initialClipId, unpublishedClips]);

  const [selectedClipId, setSelectedClipId] = useState<string>(defaultClip?.id ?? "");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setDropdownOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);
  const [title, setTitle] = useState<string>(
    defaultClip ? defaultClip.title.slice(0, 100) : ""
  );
  const [description, setDescription] = useState<string>(
    defaultClip ? defaultClip.description : ""
  );
  const [hashtags, setHashtags] = useState<string>(
    defaultClip
      ? defaultClip.hashtags.join(" ") || "#Shorts"
      : "#Shorts"
  );
  const [privacy, setPrivacy] = useState<YouTubePrivacyStatus>("private");
  const [scheduleAt, setScheduleAt] = useState<string>("");
  const [approvalConfirmed, setApprovalConfirmed] = useState<boolean>(false);

  const [disconnecting, setDisconnecting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [optimizing, setOptimizing] = useState(false);
  const [suggestedTitles, setSuggestedTitles] = useState<string[]>([]);
  const [nowMs, setNowMs] = useState<number>(initialNowMs);
  const [errorMsg, setErrorMsg] = useState<string>(callbackError ?? "");

  const scheduleSuggestions = useMemo(
    () => buildNext5ScheduleSlots(visibleHistory, nowMs),
    [visibleHistory, nowMs]
  );
  const [successMsg, setSuccessMsg] = useState<string>(
    callbackConnected
      ? "YouTube channel connected cleanly. Select a Short and click Approve and upload when ready."
      : ""
  );

  const selectedClip = useMemo(
    () => unpublishedClips.find((c) => c.id === selectedClipId) ?? null,
    [unpublishedClips, selectedClipId]
  );

  function handleSelectClip(nextId: string) {
    setSelectedClipId(nextId);
    setDropdownOpen(false);
    const clip = unpublishedClips.find((c) => c.id === nextId);
    if (clip) {
      setTitle(clip.title.slice(0, 100));
      setDescription(clip.description);
      setHashtags(clip.hashtags.join(" ") || "#Shorts");
    } else {
      setTitle("");
      setDescription("");
      setHashtags("#Shorts");
    }
    setApprovalConfirmed(false);
    setSuggestedTitles([]);
  }

  async function handleOptimizeSeo() {
    if (!selectedClipId) return;
    setOptimizing(true);
    setErrorMsg("");
    try {
      const res = await apiFetch("/api/youtube/optimize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clipId: selectedClipId }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        titles?: string[];
        description?: string;
        hashtags?: string[];
        error?: string;
      };
      if (!res.ok || !data.titles?.length) {
        throw new Error(data.error ?? "Failed to optimize title and hashtags.");
      }
      setSuggestedTitles(data.titles);
      setTitle(data.titles[0].slice(0, 100));
      if (data.description) setDescription(data.description);
      if (data.hashtags?.length) setHashtags(data.hashtags.join(" "));
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not generate SEO suggestions."
      );
    } finally {
      setOptimizing(false);
    }
  }

  function handleScheduleChange(value: string) {
    setScheduleAt(value);
    if (value && privacy !== "private") {
      setPrivacy("private");
    }
  }

  async function handleDisconnect() {
    setDisconnecting(true);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const res = await apiFetch("/api/youtube/status", { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? "Failed to disconnect channel.");
      }
      setAccount((prev) => ({
        connected: false,
        configured: prev.configured,
        testingModeNotice: prev.testingModeNotice,
      }));
      setApprovalConfirmed(false);
      setSuccessMsg("YouTube channel disconnected.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to disconnect.");
    } finally {
      setDisconnecting(false);
    }
  }

  async function handleApproveAndUpload(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!account.connected) {
      setErrorMsg("Connect your YouTube channel first.");
      return;
    }
    if (!selectedClipId) {
      setErrorMsg("Select a rendered Short first.");
      return;
    }
    if (!approvalConfirmed) {
      setErrorMsg("Tick the approval box before uploading to YouTube.");
      return;
    }

    let publishAtIso: string | undefined;
    if (scheduleAt) {
      const dt = new Date(scheduleAt);
      if (Number.isNaN(dt.getTime())) {
        setErrorMsg("Please choose a valid schedule date and time.");
        return;
      }
      publishAtIso = dt.toISOString();
    }

    setUploading(true);
    try {
      const res = await apiFetch("/api/youtube/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clipId: selectedClipId,
          title: title.trim(),
          description: description.trim(),
          hashtags,
          privacy: publishAtIso ? "private" : privacy,
          ...(publishAtIso ? { publishAt: publishAtIso } : {}),
          approvalConfirmed: true,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        published?: SerializedPublishedVideo;
        error?: string;
      };
      if (!res.ok || !data.published) {
        throw new Error(data.error ?? "YouTube upload failed.");
      }

      const nextHistory = [data.published!, ...history];
      const nextPublishedIds = new Set(nextHistory.map((h) => h.clipId));
      const nextClip = readyClips.find((c) => !nextPublishedIds.has(c.id));

      setHistory(nextHistory);
      setNowMs(Date.now());
      setSelectedClipId(nextClip?.id ?? "");
      setTitle(nextClip ? nextClip.title.slice(0, 100) : "");
      setDescription(nextClip ? nextClip.description : "");
      setHashtags(
        nextClip ? nextClip.hashtags.join(" ") || "#Shorts" : "#Shorts"
      );
      setSuggestedTitles([]);
      setApprovalConfirmed(false);
      setScheduleAt("");
      setSuccessMsg(
        `Uploaded "${data.published.title}" to ${data.published.channelTitle} (${data.published.statusText}).`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to upload Short to YouTube."
      );
    } finally {
      setUploading(false);
    }
  }

  const canUpload =
    account.connected &&
    Boolean(selectedClipId) &&
    title.trim().length > 0 &&
    approvalConfirmed &&
    !uploading;

  return (
    <div className="space-y-6">
      {/* Header matching design-reference/desktop-09-youtube-publishing.png */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[28px] md:text-[32px] font-extrabold tracking-tight text-[#111111]">
            YouTube publishing
          </h1>
          <p className="mt-1 text-[15px] text-[#52525b]">
            Nothing is published without your approval.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {account.connected ? (
            <>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#d4d4d8] bg-[#f4f4f5] px-3.5 py-2 text-[14px] font-semibold text-[#111111] min-h-[44px]">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-full bg-[#16a34a]"
                />
                <span className="truncate max-w-[180px]">
                  {account.channelTitle}
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  void openAuthenticatedBackendUrl("/api/youtube/connect")
                }
                className="inline-flex items-center justify-center rounded-full bg-[#6D4AFF] hover:bg-[#5b38e8] text-white px-5 py-2.5 text-[15px] font-semibold transition-colors min-h-[44px] cursor-pointer"
              >
                Reconnect
              </button>
              <button
                type="button"
                onClick={handleDisconnect}
                disabled={disconnecting}
                className="cf-btn-secondary min-h-[44px] cursor-pointer"
              >
                {disconnecting ? "Disconnecting..." : "Disconnect"}
              </button>
            </>
          ) : account.configured ? (
            <button
              type="button"
              onClick={() =>
                void openAuthenticatedBackendUrl("/api/youtube/connect")
              }
              className="inline-flex items-center justify-center rounded-full bg-[#6D4AFF] hover:bg-[#5b38e8] text-white px-6 py-2.5 text-[15px] font-semibold transition-colors min-h-[44px] w-full sm:w-auto cursor-pointer"
            >
              Connect channel
            </button>
          ) : (
            <Link
              href="/settings"
              className="cf-btn-secondary min-h-[44px] w-full sm:w-auto"
            >
              Configure OAuth in .env
            </Link>
          )}
        </div>
      </div>

      {/* Notices & Status Feedback */}
      <div className="rounded-2xl border border-[#e4e4e7] bg-[#f4f4f5]/70 px-4 py-3 text-[13px] text-[#52525b] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <span>
          <strong className="font-semibold text-[#111111]">
            OAuth Testing Notice:
          </strong>{" "}
          {account.testingModeNotice}
        </span>
        {account.connected && account.connectedAt && (
          <span
            suppressHydrationWarning
            className="text-[12px] text-[#52525b] shrink-0"
          >
            Connected {formatDateTime(account.connectedAt)}
          </span>
        )}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-2xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[14px] text-[#b91c1c]"
        >
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="rounded-2xl border border-[#bbf7d0] bg-[#f0fdf4] px-4 py-3 text-[14px] text-[#15803d]"
        >
          {successMsg}
        </div>
      )}

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Card: Publish a Short */}
        <section className="lg:col-span-6 cf-card">
          <h2 className="text-[18px] font-bold text-[#111111] mb-4">
            Publish a Short
          </h2>

          {unpublishedClips.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#d4d4d8] p-6 text-center space-y-3">
              <p className="text-[15px] text-[#52525b]">
                {readyClips.length === 0
                  ? "No rendered Shorts are ready to publish yet."
                  : "All rendered Shorts have already been published!"}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                {readyClips.length > 0 && (
                  <Link href="/shorts" className="cf-btn-secondary min-h-[44px]">
                    View Shorts
                  </Link>
                )}
                <Link href="/projects/new" className="cf-btn-primary min-h-[44px]">
                  Create a project
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleApproveAndUpload} className="space-y-4">
              <div ref={dropdownRef} className="relative">
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="yt-clip-dropdown-btn"
                    className="block text-[14px] font-semibold text-[#111111]"
                  >
                    Select rendered Short
                  </label>
                  <span className="text-[12px] text-[#52525b]">
                    {unpublishedClips.length} remaining
                  </span>
                </div>

                <button
                  id="yt-clip-dropdown-btn"
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={dropdownOpen}
                  onClick={() => setDropdownOpen((prev) => !prev)}
                  className={`w-full flex items-center justify-between gap-3 rounded-xl border bg-white px-3.5 py-2.5 text-left transition-all min-h-[46px] cursor-pointer shadow-[0_1px_2px_rgba(0,0,0,0.03)] ${
                    dropdownOpen
                      ? "border-[#6D4AFF] ring-2 ring-[#EDE9FE]"
                      : "border-[#d4d4d8] hover:border-[#a1a1aa]"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    {selectedClip ? (
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[15px] font-medium text-[#111111] truncate">
                          {selectedClip.title}
                        </span>
                        <span className="shrink-0 rounded-full bg-[#f4f4f5] px-2 py-0.5 text-[11px] font-semibold text-[#52525b]">
                          {formatDuration(selectedClip.duration)} · {selectedClip.category}
                        </span>
                      </div>
                    ) : (
                      <span className="text-[15px] text-[#71717a]">
                        Choose a Short...
                      </span>
                    )}
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-[#52525b] shrink-0 transition-transform duration-150 ${
                      dropdownOpen ? "rotate-180 text-[#6D4AFF]" : ""
                    }`}
                  />
                </button>

                {dropdownOpen && (
                  <div
                    role="listbox"
                    aria-label="Unpublished Shorts"
                    className="absolute left-0 right-0 z-30 mt-2 rounded-2xl border border-[#e4e4e7] bg-white p-1.5 shadow-[0_14px_36px_rgba(17,17,17,0.12)] max-h-[280px] overflow-y-auto space-y-1"
                  >
                    {unpublishedClips.map((clip) => {
                      const active = clip.id === selectedClipId;
                      const thumb =
                        projectThumbnails[clip.projectId] || clip.thumbnailUrl;
                      return (
                        <button
                          key={clip.id}
                          type="button"
                          role="option"
                          aria-selected={active}
                          onClick={() => handleSelectClip(clip.id)}
                          className={`w-full flex items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer ${
                            active
                              ? "bg-[#EDE9FE] text-[#111111]"
                              : "hover:bg-[#f4f4f5] text-[#111111]"
                          }`}
                        >
                          {thumb ? (
                            <Image
                              src={thumb}
                              alt=""
                              width={32}
                              height={44}
                              unoptimized
                              className="w-8 h-11 rounded-md object-cover border border-[#e4e4e7] shrink-0 bg-[#111111]"
                            />
                          ) : (
                            <div className="w-8 h-11 rounded-md bg-[#111111] text-white text-[10px] font-semibold flex items-center justify-center shrink-0">
                              9:16
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div
                              className={`text-[14px] truncate ${
                                active ? "font-bold" : "font-medium"
                              }`}
                            >
                              {clip.title}
                            </div>
                            <div className="text-[12px] text-[#52525b] mt-0.5">
                              {formatDuration(clip.duration)} · {clip.category} · Score{" "}
                              {clip.score}
                            </div>
                          </div>
                          {active && (
                            <Check className="w-4 h-4 text-[#6D4AFF] shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {selectedClip && (
                <div className="flex items-center gap-3 rounded-xl border border-[#e4e4e7] bg-[#fafafa] p-3">
                  {projectThumbnails[selectedClip.projectId] ||
                  selectedClip.thumbnailUrl ? (
                    <Image
                      src={
                        projectThumbnails[selectedClip.projectId] ||
                        selectedClip.thumbnailUrl!
                      }
                      alt={selectedClip.title}
                      width={44}
                      height={64}
                      unoptimized
                      className="h-16 w-11 rounded-lg object-cover border border-[#e4e4e7] shrink-0 bg-[#111111]"
                    />
                  ) : (
                    <div className="h-16 w-11 rounded-lg bg-[#111111] text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
                      9:16
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-[14px] font-semibold text-[#111111] truncate">
                      {selectedClip.title}
                    </div>
                    <div className="text-[12px] text-[#52525b] mt-0.5">
                      {formatDuration(selectedClip.duration)} · {selectedClip.category} · Score{" "}
                      {selectedClip.score}
                      {projectThumbnails[selectedClip.projectId]
                        ? " · Custom thumbnail attached"
                        : ""}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-3">
                      <Link
                        href={`/clips/${selectedClip.id}/edit`}
                        className="text-[12px] font-semibold text-[#6D4AFF] hover:underline"
                      >
                        Open in Clip Editor
                      </Link>
                      <button
                        type="button"
                        onClick={handleOptimizeSeo}
                        disabled={optimizing}
                        className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#111111] hover:text-[#6D4AFF] cursor-pointer disabled:opacity-50"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#6D4AFF]" />
                        <span>
                          {optimizing
                            ? "Optimizing SEO..."
                            : "AI Viral Title & Tags"}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {suggestedTitles.length > 0 && (
                <div className="rounded-xl border border-[#ddd6fe] bg-[#faf8ff] p-3 space-y-2">
                  <div className="text-[12px] font-semibold text-[#5b21b6]">
                    Pick an AI-optimized title:
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {suggestedTitles.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setTitle(opt.slice(0, 100))}
                        className={`text-left rounded-lg border px-2.5 py-1.5 text-[13px] transition-colors cursor-pointer ${
                          title === opt
                            ? "border-[#6D4AFF] bg-[#EDE9FE] font-semibold text-[#111111]"
                            : "border-[#e4e4e7] bg-white text-[#52525b] hover:text-[#111111]"
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="yt-title"
                    className="block text-[14px] font-semibold text-[#111111]"
                  >
                    Title
                  </label>
                  <span className="text-[12px] text-[#52525b]">
                    {title.length}/100
                  </span>
                </div>
                <input
                  id="yt-title"
                  type="text"
                  maxLength={100}
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="3 hooks you never noticed"
                  className="w-full rounded-xl border border-[#d4d4d8] bg-white px-3.5 py-2.5 text-[15px] text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#6D4AFF] min-h-[44px]"
                />
              </div>

              <div>
                <label
                  htmlFor="yt-description"
                  className="block text-[14px] font-semibold text-[#111111] mb-1.5"
                >
                  Description
                </label>
                <textarea
                  id="yt-description"
                  rows={2}
                  maxLength={4500}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional description shown below the Short"
                  className="w-full rounded-xl border border-[#d4d4d8] bg-white px-3.5 py-2.5 text-[15px] text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]"
                />
              </div>

              <div>
                <label
                  htmlFor="yt-hashtags"
                  className="block text-[14px] font-semibold text-[#111111] mb-1.5"
                >
                  Hashtags
                </label>
                <input
                  id="yt-hashtags"
                  type="text"
                  value={hashtags}
                  onChange={(e) => setHashtags(e.target.value)}
                  placeholder="#Shorts #Content #Creator"
                  className="w-full rounded-xl border border-[#d4d4d8] bg-white px-3.5 py-2.5 text-[15px] text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#6D4AFF] min-h-[44px]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="yt-privacy"
                    className="block text-[14px] font-semibold text-[#111111] mb-1.5"
                  >
                    Privacy
                  </label>
                  <select
                    id="yt-privacy"
                    value={scheduleAt ? "private" : privacy}
                    disabled={Boolean(scheduleAt)}
                    onChange={(e) =>
                      setPrivacy(e.target.value as YouTubePrivacyStatus)
                    }
                    className="w-full rounded-xl border border-[#d4d4d8] bg-white px-3.5 py-2.5 text-[15px] text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#6D4AFF] min-h-[44px] disabled:bg-[#f4f4f5]"
                  >
                    <option value="private">Private</option>
                    <option value="unlisted">Unlisted</option>
                    <option value="public">Public</option>
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="yt-schedule"
                      className="block text-[14px] font-semibold text-[#111111]"
                    >
                      Schedule
                    </label>
                    {scheduleAt && (
                      <button
                        type="button"
                        onClick={() => handleScheduleChange("")}
                        className="text-[12px] font-semibold text-[#6D4AFF] hover:underline cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <input
                    id="yt-schedule"
                    type="datetime-local"
                    value={scheduleAt}
                    onChange={(e) => handleScheduleChange(e.target.value)}
                    className="w-full rounded-xl border border-[#d4d4d8] bg-white px-3.5 py-2.5 text-[15px] text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#6D4AFF] min-h-[44px]"
                  />
                </div>
              </div>

              {scheduleSuggestions.length > 0 && (
                <div className="rounded-xl border border-[#e4e4e7] bg-[#fafafa] p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[12px]">
                    <span className="font-semibold text-[#111111]">
                      Suggested daily 5-Short peak slots
                    </span>
                    <span className="text-[#52525b]">
                      Auto-skips already scheduled times
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {scheduleSuggestions.map((slot) => {
                      const active = scheduleAt === slot.value;
                      return (
                        <button
                          key={slot.value}
                          type="button"
                          onClick={() => handleScheduleChange(slot.value)}
                          className={`rounded-full border px-3 py-1.5 text-[12px] transition-colors cursor-pointer ${
                            active
                              ? "border-[#6D4AFF] bg-[#EDE9FE] font-semibold text-[#111111]"
                              : "border-[#d4d4d8] bg-white text-[#52525b] hover:text-[#111111] hover:border-[#6D4AFF]/50"
                          }`}
                        >
                          <span className="font-semibold text-[#111111]">
                            {slot.dayLabel} {slot.timeLabel}
                          </span>{" "}
                          <span className="text-[#71717a]">· {slot.hint}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {scheduleAt && (
                <p className="text-[12px] text-[#52525b]">
                  YouTube requires scheduled Shorts to upload as{" "}
                  <strong>Private</strong> first and publish automatically at the
                  scheduled time.
                </p>
              )}

              <label className="flex items-start gap-3 rounded-xl border border-[#e4e4e7] bg-[#fafafa] p-3.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={approvalConfirmed}
                  onChange={(e) => setApprovalConfirmed(e.target.checked)}
                  className="mt-0.5 h-5 w-5 rounded border-[#d4d4d8] accent-[#6D4AFF] shrink-0"
                />
                <span className="text-[14px] text-[#111111] leading-snug">
                  I reviewed this Short, title, hashtags, and privacy setting and
                  explicitly approve uploading it to YouTube.
                </span>
              </label>

              <button
                type="submit"
                disabled={!canUpload}
                className="cf-btn-primary w-full min-h-[48px] cursor-pointer"
              >
                {uploading ? "Uploading to YouTube..." : "Approve and upload"}
              </button>

              {!account.connected && (
                <p className="text-[13px] text-[#52525b] text-center">
                  Connect your YouTube channel above to enable uploading.
                </p>
              )}
            </form>
          )}
        </section>

        {/* Right Card: Upload history */}
        <section className="lg:col-span-6 cf-card">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="text-[18px] font-bold text-[#111111]">
              Upload history
            </h2>
            <span className="text-[13px] text-[#52525b]">
              {visibleHistory.length}{" "}
              {visibleHistory.length === 1 ? "Short" : "Shorts"}
            </span>
          </div>

          {!account.connected ? (
            <div className="rounded-xl border border-dashed border-[#d4d4d8] p-6 text-center text-[15px] text-[#52525b]">
              Connect your YouTube channel above to view its upload history.
            </div>
          ) : visibleHistory.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#d4d4d8] p-6 text-center text-[15px] text-[#52525b]">
              No Shorts have been uploaded to <strong>{account.channelTitle}</strong> yet.
              Uploads only happen after you click <strong>Approve and upload</strong>.
            </div>
          ) : (
            <ul className="divide-y divide-[#e4e4e7]">
              {visibleHistory.map((item) => (
                <li
                  key={item.id}
                  className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5"
                >
                  <div className="min-w-0">
                    <div className="text-[15px] font-semibold text-[#111111] truncate">
                      {item.title}
                    </div>
                    <div className="text-[13px] text-[#52525b] mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span suppressHydrationWarning>
                        {formatDateTime(item.createdAt)}
                      </span>
                      <span>·</span>
                      <span>{item.channelTitle}</span>
                      {item.publishAt && (
                        <>
                          <span>·</span>
                          <span suppressHydrationWarning>
                            Scheduled {formatDateTime(item.publishAt)}
                          </span>
                        </>
                      )}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[12px] font-semibold">
                      <a
                        href={item.watchUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#6D4AFF] hover:underline"
                      >
                        View Short ↗
                      </a>
                      <a
                        href={item.studioUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#52525b] hover:text-[#111111] hover:underline"
                      >
                        YouTube Studio ↗
                      </a>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="inline-flex items-center rounded-full border border-[#e4e4e7] bg-[#ffffff] px-3 py-1 text-[13px] font-medium text-[#52525b]">
                      {privacyLabel(item.privacyStatus)}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full border px-3 py-1 text-[13px] font-semibold ${statusPillClasses(
                        item.statusText
                      )}`}
                    >
                      {item.statusText}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
