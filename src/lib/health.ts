export type ServiceState = "connected" | "missing" | "error";

export interface ServiceHealthItem {
  id: "mongodb" | "cloudinary" | "groq" | "gemini";
  name: string;
  state: ServiceState;
  label: string;
  detail?: string;
  latencyMs?: number;
}

export interface HealthReport {
  ok: boolean;
  status: "ok" | "degraded";
  timestamp: string;
  services: ServiceHealthItem[];
}
