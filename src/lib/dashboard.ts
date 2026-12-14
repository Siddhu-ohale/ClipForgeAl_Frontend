export interface DashboardSummary {
  stats: {
    videos: number;
    shorts: number;
    jobsRunning: number;
    completed: number;
    storageBytes: number;
  };
  recentProjects: Array<{
    id: string;
    title: string;
    status: string;
    shortsCount: number;
    progress: number;
    step: string;
    createdAt: string;
  }>;
}
