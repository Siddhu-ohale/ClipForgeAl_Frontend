export interface StorageItem {
  id: string;
  kind: "original" | "short";
  filename: string;
  projectId: string;
  bytes: number;
  format: string;
  duration: number;
  secureUrl: string;
  publicId: string;
  createdAt: string;
}

export interface StorageSummary {
  totalBytes: number;
  count: number;
  items: StorageItem[];
}
