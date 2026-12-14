import { NewProjectClient } from "@/components/NewProjectClient";
import { backendServerFetch } from "@/lib/serverApi";
import type { CaptionTemplate } from "@/types/db";

export const dynamic = "force-dynamic";

interface BackendSettingsPayload {
  defaultDuration: number;
  maxAutoClips: number;
  defaultLanguage: string;
  defaultCaptionTemplate: CaptionTemplate;
  maxVideoSizeMb?: number;
}

export default async function NewProjectPage() {
  const settings = await backendServerFetch<BackendSettingsPayload>(
    "/api/settings"
  ).catch(() => null);

  return (
    <NewProjectClient
      maxVideoSizeMb={settings?.maxVideoSizeMb ?? 500}
      defaultDuration={settings?.defaultDuration ?? 30}
      defaultMaxAutoClips={settings?.maxAutoClips ?? 20}
      defaultLanguage={settings?.defaultLanguage ?? "auto"}
      defaultCaptionTemplate={settings?.defaultCaptionTemplate ?? "bold-viral"}
    />
  );
}
