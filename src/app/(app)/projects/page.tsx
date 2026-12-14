import {
  ProjectsClient,
  type ProjectsListResponse,
} from "@/components/ProjectsClient";
import { backendServerFetch } from "@/lib/serverApi";

export const dynamic = "force-dynamic";

const EMPTY_PROJECTS: ProjectsListResponse = {
  page: 1,
  limit: 10,
  total: 0,
  projects: [],
};

export default async function MyProjectsPage() {
  const initialData = await backendServerFetch<ProjectsListResponse>(
    "/api/projects?page=1&limit=10"
  ).catch(() => EMPTY_PROJECTS);

  return <ProjectsClient initialData={initialData} />;
}
