"use client";

import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { HealthReport } from "@/lib/health";
import type { CaptionTemplate } from "@/types/db";
import { cn } from "@/lib/utils";

interface SettingsValues {
  defaultDuration: number;
  maxAutoClips: number;
  defaultLanguage: string;
  defaultCaptionTemplate: CaptionTemplate;
}

export function SettingsClient({
  initialSettings,
  initialHealth,
  youtubeConfigured,
}: {
  initialSettings: SettingsValues;
  initialHealth: HealthReport;
  youtubeConfigured: boolean;
}) {
  const [defaultDuration, setDefaultDuration] = useState(
    initialSettings.defaultDuration
  );
  const [maxAutoClips, setMaxAutoClips] = useState(
    initialSettings.maxAutoClips
  );
  const [defaultLanguage, setDefaultLanguage] = useState(
    initialSettings.defaultLanguage
  );
  const [defaultCaptionTemplate, setDefaultCaptionTemplate] =
    useState<CaptionTemplate>(initialSettings.defaultCaptionTemplate);

  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [health, setHealth] = useState<HealthReport>(initialHealth);
  const [rechecking, setRechecking] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveMessage(null);
    setSaveError(null);
    try {
      const res = await apiFetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          defaultDuration,
          maxAutoClips,
          defaultLanguage,
          defaultCaptionTemplate,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to save settings");
      setSaveMessage("Defaults saved.");
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  async function handleRecheckAll() {
    setRechecking(true);
    try {
      const res = await apiFetch("/api/health?refresh=1");
      const fresh: HealthReport = await res.json();
      setHealth(fresh);
    } finally {
      setRechecking(false);
    }
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-[28px] md:text-[32px] font-extrabold tracking-tight text-[#111111]">
          Settings
        </h1>
        <p className="mt-1 text-[15px] text-[#52525b]">
          Keys live on your backend server environment, never in the browser.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
        {/* Defaults Card */}
        <form onSubmit={handleSave} className="cf-card flex flex-col gap-4">
          <h2 className="text-[16px] font-bold">Defaults</h2>

          <div>
            <label
              htmlFor="set-duration"
              className="block text-[14px] font-bold mb-1.5"
            >
              Clip duration
            </label>
            <select
              id="set-duration"
              value={defaultDuration}
              onChange={(e) => setDefaultDuration(Number(e.target.value))}
              className="w-full min-h-[44px] px-3.5 py-2.5 border border-[#d4d4d8] rounded-[10px] text-[14px] bg-white"
            >
              <option value={15}>15 seconds</option>
              <option value={30}>30 seconds</option>
              <option value={45}>45 seconds</option>
              <option value={60}>60 seconds</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="set-max-clips"
              className="block text-[14px] font-bold mb-1.5"
            >
              Max auto clips
            </label>
            <input
              id="set-max-clips"
              type="number"
              min={1}
              max={50}
              value={maxAutoClips}
              onChange={(e) =>
                setMaxAutoClips(
                  Math.max(1, Math.min(50, Number(e.target.value) || 1))
                )
              }
              className="w-full min-h-[44px] px-3.5 py-2.5 border border-[#d4d4d8] rounded-[10px] text-[14px] bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="set-lang"
              className="block text-[14px] font-bold mb-1.5"
            >
              Language
            </label>
            <select
              id="set-lang"
              value={defaultLanguage}
              onChange={(e) => setDefaultLanguage(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2.5 border border-[#d4d4d8] rounded-[10px] text-[14px] bg-white"
            >
              <option value="auto">Auto detect</option>
              <option value="en">English</option>
              <option value="hi">Hindi</option>
              <option value="hinglish">Hinglish</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="set-tpl"
              className="block text-[14px] font-bold mb-1.5"
            >
              Caption style
            </label>
            <select
              id="set-tpl"
              value={defaultCaptionTemplate}
              onChange={(e) =>
                setDefaultCaptionTemplate(e.target.value as CaptionTemplate)
              }
              className="w-full min-h-[44px] px-3.5 py-2.5 border border-[#d4d4d8] rounded-[10px] text-[14px] bg-white"
            >
              <option value="bold-viral">Bold Viral</option>
              <option value="minimal-white">Minimal White</option>
              <option value="gaming">Gaming</option>
              <option value="podcast">Podcast</option>
              <option value="cinematic">Cinematic</option>
            </select>
          </div>

          {saveError && (
            <p className="text-[13px] font-medium text-[#dc2626]">{saveError}</p>
          )}
          {saveMessage && (
            <p className="text-[13px] font-medium text-[#16a34a]">
              {saveMessage}
            </p>
          )}

          <div>
            <button
              type="submit"
              disabled={saving}
              className="cf-btn-primary min-h-[44px] px-6 cursor-pointer"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>

        {/* Connections Card */}
        <section className="cf-card">
          <h2 className="text-[16px] font-bold mb-3">Connections</h2>

          <div className="flex flex-col gap-2.5">
            {health.services.map((svc) => (
              <div
                key={svc.id}
                className="flex items-center justify-between gap-2.5 text-[15px]"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={cn(
                      "w-2.5 h-2.5 rounded-full shrink-0",
                      svc.state === "connected"
                        ? "bg-[#16a34a]"
                        : "bg-[#dc2626]"
                    )}
                  />
                  <span>{svc.label}</span>
                </div>
                {typeof svc.latencyMs === "number" && (
                  <span className="text-[12px] text-[#52525b]">
                    {svc.latencyMs}ms
                  </span>
                )}
              </div>
            ))}

            <div className="flex items-center gap-2.5 text-[15px]">
              <span
                className={cn(
                  "w-2.5 h-2.5 rounded-full shrink-0",
                  youtubeConfigured ? "bg-[#16a34a]" : "bg-[#71717a]"
                )}
              />
              <span>
                {youtubeConfigured
                  ? "YouTube OAuth configured"
                  : "YouTube, optional"}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRecheckAll}
            disabled={rechecking}
            className="cf-btn-secondary mt-5 min-h-[42px] px-5 cursor-pointer"
          >
            <RefreshCw
              className={cn("w-4 h-4", rechecking && "animate-spin")}
            />
            <span>{rechecking ? "Checking..." : "Re-check all"}</span>
          </button>
        </section>
      </div>
    </div>
  );
}
