import { notFound } from "next/navigation";
import {
  ProjectDetailClient,
  type ProjectDetailPayload,
} from "@/components/ProjectDetailClient";
import { BackendApiError, backendServerFetch } from "@/lib/serverApi";

export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let initialData: ProjectDetailPayload;
  try {
    initialData = await backendServerFetch<ProjectDetailPayload>(
      `/api/projects/${encodeURIComponent(id)}`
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

  return <ProjectDetailClient initialData={initialData} />;
}
