import type { CloudinaryAssetMeta } from "@/types/db";
import { apiFetch, buildBackendUrl, getClientAuthToken } from "@/lib/api";

const ALLOWED_VIDEO_EXTENSIONS = new Set(["mp4", "mov", "mkv", "webm"]);
const ALLOWED_IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp"]);
const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const CHUNK_SIZE_BYTES = 6 * 1024 * 1024; // 6 MB chunks for large videos
export const CLOUDINARY_DIRECT_MAX_BYTES = 95 * 1024 * 1024; // Under Cloudinary Free 100 MB cap

export interface UploadedSourceResult {
  storageMode: "cloudinary" | "temp";
  tempUploadId?: string;
  localTempPath?: string;
  cloudinary: CloudinaryAssetMeta;
}

export interface SignedUploadParams {
  signature: string;
  timestamp: number;
  cloudName: string;
  apiKey: string;
  folder: string;
  maxVideoSizeMb: number;
}

export interface UploadProgressInfo {
  percent: number;
  loadedBytes: number;
  totalBytes: number;
}

export function validateVideoFile(
  file: File,
  _maxVideoSizeMb?: number
): string | null {
  void _maxVideoSizeMb;
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  if (!ALLOWED_VIDEO_EXTENSIONS.has(ext)) {
    return "Unsupported format. Please choose an MP4, MOV, MKV, or WEBM file.";
  }
  if (file.size <= 0) {
    return "Selected file is empty.";
  }
  return null;
}

export function validateImageFile(file: File): string | null {
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  if (!ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
    return "Unsupported thumbnail format. Choose JPG, PNG, or WebP.";
  }
  if (file.size <= 0) {
    return "Selected image is empty.";
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return "Thumbnail image must be under 10 MB.";
  }
  return null;
}

export async function uploadThumbnailToCloudinary(options: {
  file: File;
  signal?: AbortSignal;
}): Promise<{
  publicId: string;
  secureUrl: string;
  bytes: number;
  width?: number;
  height?: number;
}> {
  const { file, signal } = options;
  const sigRes = await apiFetch("/api/uploads/signature", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      folder: "thumbnails",
      filename: file.name,
      fileSizeBytes: file.size,
    }),
    signal,
  });

  const sigData = (await sigRes.json().catch(() => ({}))) as SignedUploadParams & {
    error?: string;
  };
  if (!sigRes.ok) {
    throw new Error(sigData.error || "Could not start thumbnail upload.");
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", sigData.apiKey);
  formData.append("timestamp", String(sigData.timestamp));
  formData.append("signature", sigData.signature);
  formData.append("folder", sigData.folder);

  const uploadUrl = `https://api.cloudinary.com/v1_1/${sigData.cloudName}/image/upload`;
  const result = await sendXhrChunk({
    url: uploadUrl,
    formData,
    signal,
    onChunkProgress: () => {},
  });

  return {
    publicId: String(result.public_id || ""),
    secureUrl: String(result.secure_url || ""),
    bytes: Number(result.bytes || file.size),
    ...(result.width ? { width: Number(result.width) } : {}),
    ...(result.height ? { height: Number(result.height) } : {}),
  };
}

function sendXhrChunk(options: {
  url: string;
  formData: FormData;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  onChunkProgress: (loadedInChunk: number) => void;
}): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", options.url);

    if (options.headers) {
      for (const [k, v] of Object.entries(options.headers)) {
        xhr.setRequestHeader(k, v);
      }
    }

    const onAbort = () => xhr.abort();
    options.signal?.addEventListener("abort", onAbort, { once: true });

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) {
        options.onChunkProgress(ev.loaded);
      }
    };

    xhr.onload = () => {
      options.signal?.removeEventListener("abort", onAbort);
      let data: Record<string, unknown> = {};
      try {
        data = JSON.parse(xhr.responseText || "{}");
      } catch {
        data = {};
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data);
        return;
      }
      const errObj = data.error as { message?: string } | undefined;
      const msg =
        errObj?.message ||
        `Cloudinary upload failed (HTTP ${xhr.status}). Free Cloudinary accounts typically limit videos to 100 MB.`;
      reject(new Error(msg));
    };

    xhr.onerror = () => {
      options.signal?.removeEventListener("abort", onAbort);
      reject(new Error("Network error while uploading to Cloudinary."));
    };

    xhr.onabort = () => {
      options.signal?.removeEventListener("abort", onAbort);
      reject(new Error("Upload cancelled."));
    };

    xhr.send(options.formData);
  });
}

function sendTempChunkXhr(options: {
  url: string;
  blob: Blob;
  headers: Record<string, string>;
  signal?: AbortSignal;
  onChunkProgress: (loadedInChunk: number) => void;
}): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", options.url);

    for (const [k, v] of Object.entries(options.headers)) {
      xhr.setRequestHeader(k, v);
    }

    const onAbort = () => xhr.abort();
    options.signal?.addEventListener("abort", onAbort, { once: true });

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) {
        options.onChunkProgress(ev.loaded);
      }
    };

    xhr.onload = () => {
      options.signal?.removeEventListener("abort", onAbort);
      let data: Record<string, unknown> = {};
      try {
        data = JSON.parse(xhr.responseText || "{}");
      } catch {
        data = {};
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data);
        return;
      }
      reject(
        new Error(
          typeof data.error === "string"
            ? data.error
            : `Temporary upload failed (HTTP ${xhr.status}).`
        )
      );
    };

    xhr.onerror = () => {
      options.signal?.removeEventListener("abort", onAbort);
      reject(new Error("Network error while uploading video."));
    };

    xhr.onabort = () => {
      options.signal?.removeEventListener("abort", onAbort);
      reject(new Error("Upload cancelled."));
    };

    xhr.send(options.blob);
  });
}

export async function uploadVideoToTempStorage(options: {
  file: File;
  onProgress: (info: UploadProgressInfo) => void;
  signal?: AbortSignal;
}): Promise<UploadedSourceResult> {
  const { file, onProgress, signal } = options;
  const uploadId = `tmp_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const totalChunks = Math.max(1, Math.ceil(file.size / CHUNK_SIZE_BYTES));
  const token = await getClientAuthToken();
  const tempUploadUrl = buildBackendUrl("/api/uploads/temp");

  let finalData: Record<string, unknown> = {};

  try {
    for (let idx = 0; idx < totalChunks; idx++) {
      if (signal?.aborted) {
        throw new Error("Upload cancelled.");
      }
      const start = idx * CHUNK_SIZE_BYTES;
      const end = Math.min(file.size, start + CHUNK_SIZE_BYTES);
      const chunk = file.slice(start, end);

      finalData = await sendTempChunkXhr({
        url: tempUploadUrl,
        blob: chunk,
        signal,
        headers: {
          "Content-Type": "application/octet-stream",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          "x-upload-id": uploadId,
          "x-filename": encodeURIComponent(file.name),
          "x-chunk-index": String(idx),
          "x-total-chunks": String(totalChunks),
          "x-total-bytes": String(file.size),
        },
        onChunkProgress: (loadedInChunk) => {
          const totalLoaded = Math.min(file.size, start + loadedInChunk);
          onProgress({
            percent: Math.min(99, Math.round((totalLoaded / file.size) * 100)),
            loadedBytes: totalLoaded,
            totalBytes: file.size,
          });
        },
      });
    }
  } catch (err) {
    await apiFetch(`/api/uploads/temp?uploadId=${encodeURIComponent(uploadId)}`, {
      method: "DELETE",
    }).catch(() => {});
    throw err;
  }

  onProgress({
    percent: 100,
    loadedBytes: file.size,
    totalBytes: file.size,
  });

  const meta = finalData.cloudinary as CloudinaryAssetMeta | undefined;
  if (!meta?.secureUrl || typeof finalData.localTempPath !== "string") {
    throw new Error("Temporary upload did not return valid video metadata.");
  }

  return {
    storageMode: "temp",
    tempUploadId: uploadId,
    localTempPath: finalData.localTempPath,
    cloudinary: meta,
  };
}

/**
 * Uploads any video size cleanly:
 * - Files <= 95 MB upload directly to Cloudinary (falling back to temp storage if rejected for size).
 * - Larger files upload in 6 MB chunks to local temp storage until Shorts extraction finishes.
 */
export async function uploadVideoSource(options: {
  file: File;
  onProgress: (info: UploadProgressInfo) => void;
  signal?: AbortSignal;
}): Promise<UploadedSourceResult> {
  if (options.file.size > CLOUDINARY_DIRECT_MAX_BYTES) {
    return uploadVideoToTempStorage(options);
  }

  try {
    const cloudinary = await uploadVideoToCloudinary(options);
    return {
      storageMode: "cloudinary",
      cloudinary,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/too large|maximum|104857600|413/i.test(msg)) {
      options.onProgress({
        percent: 0,
        loadedBytes: 0,
        totalBytes: options.file.size,
      });
      return uploadVideoToTempStorage(options);
    }
    throw err;
  }
}

export async function uploadVideoToCloudinary(options: {
  file: File;
  onProgress: (info: UploadProgressInfo) => void;
  signal?: AbortSignal;
}): Promise<CloudinaryAssetMeta> {
  const { file, onProgress, signal } = options;

  const sigRes = await apiFetch("/api/uploads/signature", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      folder: "originals",
      filename: file.name,
      fileSizeBytes: file.size,
    }),
    signal,
  });

  const sigData = (await sigRes.json().catch(() => ({}))) as SignedUploadParams & {
    error?: string;
  };
  if (!sigRes.ok) {
    throw new Error(sigData.error || "Could not start upload.");
  }

  const uploadUrl = `https://api.cloudinary.com/v1_1/${sigData.cloudName}/video/upload`;
  const uniqueUploadId = `cf_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

  let finalResult: Record<string, unknown> = {};

  if (file.size <= CHUNK_SIZE_BYTES) {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("api_key", sigData.apiKey);
    formData.append("timestamp", String(sigData.timestamp));
    formData.append("signature", sigData.signature);
    formData.append("folder", sigData.folder);

    finalResult = await sendXhrChunk({
      url: uploadUrl,
      formData,
      signal,
      onChunkProgress: (loaded) => {
        const clamped = Math.min(file.size, loaded);
        onProgress({
          percent: Math.min(99, Math.round((clamped / file.size) * 100)),
          loadedBytes: clamped,
          totalBytes: file.size,
        });
      },
    });
  } else {
    const totalChunks = Math.ceil(file.size / CHUNK_SIZE_BYTES);
    for (let idx = 0; idx < totalChunks; idx++) {
      if (signal?.aborted) {
        throw new Error("Upload cancelled.");
      }
      const start = idx * CHUNK_SIZE_BYTES;
      const end = Math.min(file.size, start + CHUNK_SIZE_BYTES);
      const chunk = file.slice(start, end);

      const formData = new FormData();
      formData.append("file", chunk, file.name);
      formData.append("api_key", sigData.apiKey);
      formData.append("timestamp", String(sigData.timestamp));
      formData.append("signature", sigData.signature);
      formData.append("folder", sigData.folder);

      finalResult = await sendXhrChunk({
        url: uploadUrl,
        formData,
        signal,
        headers: {
          "X-Unique-Upload-Id": uniqueUploadId,
          "Content-Range": `bytes ${start}-${end - 1}/${file.size}`,
        },
        onChunkProgress: (loadedInChunk) => {
          const totalLoaded = Math.min(file.size, start + loadedInChunk);
          onProgress({
            percent: Math.min(99, Math.round((totalLoaded / file.size) * 100)),
            loadedBytes: totalLoaded,
            totalBytes: file.size,
          });
        },
      });
    }
  }

  onProgress({
    percent: 100,
    loadedBytes: file.size,
    totalBytes: file.size,
  });

  return {
    publicId: String(finalResult.public_id || ""),
    assetId: finalResult.asset_id ? String(finalResult.asset_id) : undefined,
    secureUrl: String(finalResult.secure_url || ""),
    bytes: Number(finalResult.bytes || file.size),
    format: String(finalResult.format || "mp4"),
    duration: Number(finalResult.duration || 0),
    width: Number(finalResult.width || 0),
    height: Number(finalResult.height || 0),
  };
}
