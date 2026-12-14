import { SettingsClient } from "@/components/SettingsClient";
import type { HealthReport } from "@/lib/health";
import { backendServerFetch } from "@/lib/serverApi";
import type { CaptionTemplate } from "@/types/db";

export const dynamic = "force-dynamic";

interface BackendSettingsPayload {
  defaultDuration: number;
  maxAutoClips: number;
  defaultLanguage: string;
  defaultCaptionTemplate: CaptionTemplate;
  youtubeConfigured?: boolean;
}

const EMPTY_HEALTH: HealthReport = {
  ok: false,
  status: "degraded",
  timestamp: new Date(0).toISOString(),
  services: [],
};

export default async function SettingsPage() {
  const [settings, health] = await Promise.all([
    backendServerFetch<BackendSettingsPayload>("/api/settings").catch(() => ({
      defaultDuration: 30,
      maxAutoClips: 20,
      defaultLanguage: "auto",
      defaultCaptionTemplate: "bold-viral" as const,
      youtubeConfigured: false,
    })),
    backendServerFetch<HealthReport>("/api/health").catch(() => EMPTY_HEALTH),
  ]);

  return (
    <SettingsClient
      initialSettings={{
        defaultDuration: settings.defaultDuration,
        maxAutoClips: settings.maxAutoClips,
        defaultLanguage: settings.defaultLanguage,
        defaultCaptionTemplate: settings.defaultCaptionTemplate,
      }}
      initialHealth={health}
      youtubeConfigured={Boolean(settings.youtubeConfigured)}
    />
  );
}
