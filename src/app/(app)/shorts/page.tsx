import { ShortsGridClient } from "@/components/ShortsGridClient";
import type { SerializedClip } from "@/lib/serializers";
import { backendServerFetch } from "@/lib/serverApi";

export const dynamic = "force-dynamic";

export default async function GeneratedShortsPage() {
  const data = await backendServerFetch<{ clips: SerializedClip[] }>(
    "/api/clips?limit=60"
  ).catch(() => ({ clips: [] }));

  const clips = data.clips;

  return (
    <ShortsGridClient
      title="Generated Shorts"
      subtitle={`${clips.length} vertical Short${
        clips.length === 1 ? "" : "s"
      } ready to edit, download, or publish.`}
      clips={clips}
      zipHref="/api/clips/zip"
    />
  );
}
