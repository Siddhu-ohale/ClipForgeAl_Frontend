"use client";

import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { FileText, RotateCcw, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { ShortsGridClient } from "@/components/ShortsGridClient";
import { apiFetch, openAuthenticatedBackendUrl } from "@/lib/api";
import type {
  SerializedClip,
  SerializedJob,
  SerializedProject,
  SerializedSourceVideo,
  SerializedTranscript,
} from "@/lib/serializers";
import { cn } from "@/lib/utils";

export interface ProjectDetailPayload {
  project: SerializedProject;
  sourceVideo: SerializedSourceVideo | null;
  latestJob: SerializedJob | null;
  jobs: SerializedJob[];
  transcript: SerializedTranscript | null;
  clips: SerializedClip[];
}

const PROGRESS_STEPS = [
  { key: "uploaded", label: "Uploaded to cloud", minPct: 0 },
  { key: "audio", label: "Audio extracted", minPct: 16 },
  { key: "transcribed", label: "Transcribed", minPct: 35 },
  { key: "moments", label: "Finding best moments", minPct: 48 },
  { key: "rendering", label: "Rendering Shorts", minPct: 60 },
  { key: "saving", label: "Saving results", minPct: 98 },
];

function getStepState(
  stepIdx: number,
  progress: number,
  jobStatus: SerializedJob["status"]
): "done" | "active" | "pending" {
  if (jobStatus === "completed") return "done";
  const currentThreshold = PROGRESS_STEPS[stepIdx].minPct;
  const nextThreshold = PROGRESS_STEPS[stepIdx + 1]?.minPct ?? 101;
  if (progress >= nextThreshold) return "done";
  if (progress >= currentThreshold && jobStatus !== "queued") return "active";
  if (stepIdx === 0) return "done";
  return "pending";
}

function getActiveStepNumber(progress: number, status: string): number {
  if (status === "completed") return 6;
  let stepNum = 1;
  for (let i = 0; i < PROGRESS_STEPS.length; i++) {
    if (progress >= PROGRESS_STEPS[i].minPct) stepNum = i + 1;
  }
  return stepNum;
}

export function ProjectDetailClient({
  initialData,
}: {
  initialData: ProjectDetailPayload;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [showTranscript, setShowTranscript] = useState(false);

  const { data } = useQuery<ProjectDetailPayload>({
    queryKey: ["project-detail", initialData.project.id],
    queryFn: async () => {
      const res = await apiFetch(`/api/projects/${initialData.project.id}`);
      if (!res.ok) throw new Error("Failed to load project");
      return res.json();
    },
    initialData,
    refetchInterval: (query) => {
      const latest = query.state.data?.latestJob;
      if (
        latest &&
        latest.status !== "completed" &&
        latest.status !== "failed" &&
        latest.status !== "cancelled"
      ) {
        return 2000;
      }
      return false;
    },
  });

  const project = data.project;
  const latestJob = data.latestJob;
  const isRunning = Boolean(
    latestJob &&
      latestJob.status !== "completed" &&
      latestJob.status !== "failed" &&
      latestJob.status !== "cancelled"
  );

  async function handleCancelJob() {
    if (!latestJob) return;
    setActionBusy(true);
    setActionError(null);
    try {
      const res = await apiFetch(`/api/jobs/${latestJob.id}/cancel`, {
        method: "POST",
      });
      if (!res.ok) throw new Error("Could not cancel job");
      await queryClient.invalidateQueries({
        queryKey: ["project-detail", project.id],
      });
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Cancel failed");
    } finally {
      setActionBusy(false);
    }
  }

  async function handleRetryJob() {
    if (!latestJob) return;
    setActionBusy(true);
    setActionError(null);
    try {
      const res = await apiFetch(`/api/jobs/${latestJob.id}/retry`, {
        method: "POST",
      });
      if (!res.ok) throw new Error("Could not retry job");
      await queryClient.invalidateQueries({
        queryKey: ["project-detail", project.id],
      });
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Retry failed");
    } finally {
      setActionBusy(false);
    }
  }

  async function handleStartDraft() {
    setActionBusy(true);
    setActionError(null);
    try {
      const res = await apiFetch(`/api/projects/${project.id}/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ permissionConfirmed: true }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not start job");
      await queryClient.invalidateQueries({
        queryKey: ["project-detail", project.id],
      });
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Start failed");
    } finally {
      setActionBusy(false);
    }
  }

  async function handleDeleteProject() {
    setActionBusy(true);
    try {
      const res = await apiFetch(`/api/projects/${project.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        router.push("/projects");
        router.refresh();
      }
    } finally {
      setActionBusy(false);
    }
  }

  // 1. Running / Queued Job Progress View (desktop-07-job-progress.png)
  if (isRunning && latestJob) {
    const activeNum = getActiveStepNumber(latestJob.progress, latestJob.status);
    const durationMin = data.sourceVideo?.cloudinary?.duration
      ? Math.max(1, Math.round(data.sourceVideo.cloudinary.duration / 60))
      : null;

    return (
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-[28px] md:text-[32px] font-extrabold tracking-tight text-[#111111]">
              {project.title}
            </h1>
            <p className="mt-1 text-[15px] text-[#52525b]">
              Processing, you can leave this page.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCancelJob}
            disabled={actionBusy || latestJob.cancelRequested}
            className="cf-btn-secondary w-full sm:w-auto min-h-[44px] cursor-pointer"
          >
            {latestJob.cancelRequested ? "Cancelling..." : "Cancel job"}
          </button>
        </div>

        <div className="cf-card max-w-[660px]">
          <div className="w-full h-2.5 rounded-full bg-[#e4e4e7] overflow-hidden">
            <div
              className="h-full bg-[#6D4AFF] rounded-full transition-all duration-300"
              style={{ width: `${Math.max(4, latestJob.progress)}%` }}
            />
          </div>

          <p className="mt-3 text-[14px] text-[#52525b]">
            Step {activeNum} of 6: {latestJob.step}, {latestJob.progress}%
          </p>

          <div className="mt-4 flex flex-col gap-3">
            {PROGRESS_STEPS.map((step, idx) => {
              const st = getStepState(idx, latestJob.progress, latestJob.status);
              const label =
                step.key === "transcribed" && durationMin && st === "done"
                  ? `Transcribed (${durationMin} min)`
                  : step.label;
              return (
                <div
                  key={step.key}
                  className="flex items-center gap-3 text-[15px]"
                >
                  <span
                    className={cn(
                      "w-2.5 h-2.5 rounded-full shrink-0",
                      st === "done"
                        ? "bg-[#16a34a]"
                        : st === "active"
                        ? "bg-[#6D4AFF] animate-pulse"
                        : "bg-[#71717a]"
                    )}
                  />
                  <span
                    className={cn(
                      st === "pending" ? "text-[#52525b]" : "text-[#111111]"
                    )}
                  >
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // 2. Failed / Cancelled / Draft State
  if (project.status === "failed" || project.status === "cancelled" || project.status === "draft") {
    return (
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-[28px] md:text-[32px] font-extrabold tracking-tight text-[#111111]">
              {project.title}
            </h1>
            <p className="mt-1 text-[15px] text-[#52525b]">
              Status: {project.status}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {project.status === "draft" ? (
              <button
                type="button"
                onClick={handleStartDraft}
                disabled={actionBusy}
                className="cf-btn-primary min-h-[44px] cursor-pointer"
              >
                {actionBusy ? "Starting..." : "Generate Shorts"}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleRetryJob}
                disabled={actionBusy || !latestJob}
                className="cf-btn-primary min-h-[44px] cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{actionBusy ? "Retrying..." : "Retry job"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleDeleteProject}
              disabled={actionBusy}
              className="cf-btn-secondary min-h-[44px] text-[#dc2626] cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete project</span>
            </button>
          </div>
        </div>

        {(latestJob?.error || actionError) && (
          <div className="cf-card border-[#fecaca] bg-[#fef2f2] text-[#991b1b] text-[14px]">
            <div className="font-bold">Job could not finish</div>
            <p className="mt-1">{actionError || latestJob?.error}</p>
          </div>
        )}
      </div>
    );
  }

  // 3. Completed Project Results View (desktop-03-generated-shorts.png)
  const readyClips = data.clips.filter((c) => c.status === "ready");
  const durMin = data.sourceVideo?.cloudinary?.duration
    ? Math.max(1, Math.round(data.sourceVideo.cloudinary.duration / 60))
    : null;
  const subtitle = durMin
    ? `${project.mode === "auto" ? "Auto-detected" : "Generated"} from ${durMin} min of video.`
    : `${readyClips.length} vertical Shorts ready.`;

  return (
    <div>
      <ShortsGridClient
        title={`${project.title}: ${readyClips.length} Short${
          readyClips.length === 1 ? "" : "s"
        } ready`}
        subtitle={subtitle}
        clips={readyClips}
        zipHref={`/api/clips/zip?projectId=${project.id}`}
      />

      {/* Transcript & Project Controls */}
      <div className="mt-8 flex flex-wrap items-center gap-3">
        {data.transcript && (
          <>
            <button
              type="button"
              onClick={() => setShowTranscript((v) => !v)}
              className="cf-chip min-h-[38px] cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{showTranscript ? "Hide transcript" : "View transcript"}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                void openAuthenticatedBackendUrl(
                  `/api/projects/${project.id}/transcript?format=srt`
                )
              }
              className="cf-chip min-h-[38px] cursor-pointer"
            >
              Download SRT
            </button>
          </>
        )}
        <Link href="/projects" className="cf-chip min-h-[38px]">
          Back to projects
        </Link>
      </div>

      {showTranscript && data.transcript && (
        <div className="cf-card mt-4">
          <h2 className="text-[16px] font-bold mb-2">
            Transcript ({data.transcript.language})
          </h2>
          <p className="text-[14px] text-[#52525b] leading-relaxed whitespace-pre-wrap">
            {data.transcript.fullText}
          </p>
        </div>
      )}
    </div>
  );
}
