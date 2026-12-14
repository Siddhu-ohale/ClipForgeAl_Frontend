import type {
  CaptionTemplate,
  ClipCategory,
  CloudinaryAssetMeta,
  CustomThumbnailMeta,
  JobStatus,
  ProjectMode,
  ProjectStatus,
  TranscriptSegment,
  TranscriptWord,
  VideoLayoutMode,
  YouTubePrivacyStatus,
} from "@/types/db";

export interface SerializedProject {
  id: string;
  title: string;
  status: ProjectStatus;
  mode: ProjectMode;
  requestedCount: number;
  maxClips: number;
  clipDuration: number;
  language: string;
  captionTemplate: CaptionTemplate;
  layoutMode?: VideoLayoutMode;
  customThumbnail?: CustomThumbnailMeta;
  sourceVideoId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SerializedSourceVideo {
  id: string;
  projectId: string;
  storageMode?: "cloudinary" | "temp";
  tempUploadId?: string;
  tempCleanedAt?: string;
  originalFilename: string;
  cloudinary: CloudinaryAssetMeta;
  youtubeMeta?: {
    title: string;
    thumbnail: string;
    url: string;
  };
  permissionConfirmed: boolean;
  createdAt: string;
}

export interface SerializedJob {
  id: string;
  projectId: string;
  type: "process_project" | "rerender_clip";
  status: JobStatus;
  progress: number;
  step: string;
  attempts: number;
  error?: string;
  cancelRequested: boolean;
  clipId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SerializedClip {
  id: string;
  projectId: string;
  start: number;
  end: number;
  duration: number;
  title: string;
  description: string;
  hashtags: string[];
  category: ClipCategory;
  hook: string;
  reason: string;
  score: number;
  status: "pending" | "rendering" | "ready" | "failed";
  cloudinary?: CloudinaryAssetMeta;
  thumbnailUrl?: string;
  captionTemplate: CaptionTemplate;
  editedByUser: boolean;
  safeAreaWarning?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SerializedTranscript {
  projectId: string;
  language: string;
  segments: TranscriptSegment[];
  words: TranscriptWord[];
  fullText: string;
  updatedAt: string;
}

export interface SerializedYouTubeAccount {
  connected: boolean;
  configured: boolean;
  channelId?: string;
  channelTitle?: string;
  channelThumbnail?: string;
  connectedAt?: string;
  testingModeNotice: string;
}

export interface SerializedPublishedVideo {
  id: string;
  clipId: string;
  projectId: string;
  channelId: string;
  channelTitle: string;
  youtubeVideoId: string;
  watchUrl: string;
  studioUrl: string;
  title: string;
  description: string;
  hashtags: string[];
  privacy: YouTubePrivacyStatus;
  publishAt?: string;
  statusText: string;
  uploadStatus: string;
  privacyStatus: YouTubePrivacyStatus;
  approvedAt: string;
  createdAt: string;
}
