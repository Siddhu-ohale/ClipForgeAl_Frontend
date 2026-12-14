import { notFound } from "next/navigation";
import { ClipEditorClient } from "@/components/ClipEditorClient";
import type {
  SerializedClip,
  SerializedProject,
  SerializedSourceVideo,
  SerializedTranscript,
} from "@/lib/serializers";
import { BackendApiError, backendServerFetch } from "@/lib/serverApi";

export const dynamic = "force-dynamic";

interface ClipDetailResponse {
  clip: SerializedClip;
  project: SerializedProject | null;
  sourceVideo: SerializedSourceVideo | null;
  transcript: SerializedTranscript | null;
  activeJobId: string | null;
}

export default async function ClipEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let data: ClipDetailResponse;
  try {
    data = await backendServerFetch<ClipDetailResponse>(
      `/api/clips/${encodeURIComponent(id)}`
    );
  } catch (err) {
    if (
      err instanceof BackendApiError &&
      (err.status === 404 || err.status === 400)
    ) {
      notFound();
    }
    throw err;
  }

  return (
    <ClipEditorClient
      initialClip={data.clip}
      project={data.project}
      sourceVideo={data.sourceVideo}
      transcript={data.transcript}
      initialActiveJobId={data.activeJobId}
    />
  );
}
