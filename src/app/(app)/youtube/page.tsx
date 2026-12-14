import { YouTubeClient } from "@/components/YouTubeClient";
import type {
  SerializedClip,
  SerializedPublishedVideo,
  SerializedYouTubeAccount,
} from "@/lib/serializers";
import { backendServerFetch } from "@/lib/serverApi";

export const dynamic = "force-dynamic";

interface YouTubeWorkspacePayload {
  account: SerializedYouTubeAccount;
  history: SerializedPublishedVideo[];
  readyClips: SerializedClip[];
  projectThumbnails: Record<string, string>;
}

const FALLBACK_ACCOUNT: SerializedYouTubeAccount = {
  connected: false,
  configured: false,
  testingModeNotice:
    "Google OAuth apps in Testing mode expire refresh tokens after ~7 days.",
};

async function getPageData() {
  const data = await backendServerFetch<YouTubeWorkspacePayload>(
    "/api/youtube/status?includeClips=1"
  ).catch(() => ({
    account: FALLBACK_ACCOUNT,
    history: [],
    readyClips: [],
    projectThumbnails: {},
  }));
  return { data, nowMs: Date.now() };
}

export default async function YouTubePublishingPage({
  searchParams,
}: {
  searchParams: Promise<{
    clipId?: string;
    connected?: string;
    error?: string;
  }>;
}) {
  const params = await searchParams;
  const { data, nowMs } = await getPageData();

  return (
    <YouTubeClient
      initialAccount={data.account}
      initialHistory={data.history}
      readyClips={data.readyClips}
      projectThumbnails={data.projectThumbnails}
      initialNowMs={nowMs}
      initialClipId={params.clipId}
      callbackConnected={params.connected === "1"}
      callbackError={params.error}
    />
  );
}
