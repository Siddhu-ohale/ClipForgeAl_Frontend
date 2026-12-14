import { DashboardClient } from "@/components/DashboardClient";
import type { DashboardSummary } from "@/lib/dashboard";
import type { HealthReport } from "@/lib/health";
import { backendServerFetch } from "@/lib/serverApi";

export const dynamic = "force-dynamic";

const EMPTY_SUMMARY: DashboardSummary = {
  stats: {
    videos: 0,
    shorts: 0,
    jobsRunning: 0,
    completed: 0,
    storageBytes: 0,
  },
  recentProjects: [],
};

const EMPTY_HEALTH: HealthReport = {
  ok: false,
  status: "degraded",
  timestamp: new Date(0).toISOString(),
  services: [],
};

export default async function DashboardPage() {
  const [initialSummary, initialHealth] = await Promise.all([
    backendServerFetch<DashboardSummary>("/api/dashboard").catch(
      () => EMPTY_SUMMARY
    ),
    backendServerFetch<HealthReport>("/api/health").catch(() => EMPTY_HEALTH),
  ]);

  return (
    <DashboardClient
      initialSummary={initialSummary}
      initialHealth={initialHealth}
    />
  );
}
