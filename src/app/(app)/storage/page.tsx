import { StorageClient } from "@/components/StorageClient";
import { backendServerFetch } from "@/lib/serverApi";
import type { StorageSummary } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function CloudStoragePage() {
  const initialData = await backendServerFetch<StorageSummary>(
    "/api/storage"
  ).catch(() => ({
    totalBytes: 0,
    count: 0,
    items: [],
  }));

  return <StorageClient initialData={initialData} />;
}
