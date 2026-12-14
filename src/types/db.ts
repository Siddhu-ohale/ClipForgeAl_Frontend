export type ProjectMode = "fixed" | "auto";
export type ProjectStatus =
  | "draft"
  | "queued"
  | "processing"
  | "completed"
  | "failed"
  | "cancelled";

export type CaptionTemplate =
  | "bold-viral"
  | "minimal-white"
  | "gaming"
  | "podcast"
  | "cinematic";

export type ClipCategory =
  | "Funny"
  | "Educational"
  | "Motivational"
  | "Emotional"
  | "Gaming"
  | "Podcast"
  | "Interview"
  | "Storytelling"
  | "Interesting Facts"
  | "Reactions"
  | "News and Commentary"
  | "Other";

export type JobStatus =
  | "queued"
  | "uploading"
  | "processing"
  | "transcribing"
  | "analyzing"
  | "generating"
  | "rendering"
  | "uploading_results"
  | "completed"
  | "failed"
  | "cancelled";

export interface CloudinaryAssetMeta {
  publicId: string;
  assetId?: string;
  secureUrl: string;
  bytes: number;
  format: string;
  duration: number;
  width: number;
  height: number;
}

export type VideoLayoutMode =
  | "smart-portrait"
  | "clean-fit"
  | "crop-fill"
  | "blur-fit";

export interface CustomThumbnailMeta {
  publicId: string;
  secureUrl: string;
  bytes: number;
  width?: number;
  height?: number;
}

export interface TranscriptWord {
  word: string;
  start: number;
  end: number;
}

export interface TranscriptSegment {
  id: number;
  start: number;
  end: number;
  text: string;
}

export type YouTubePrivacyStatus = "private" | "unlisted" | "public";
