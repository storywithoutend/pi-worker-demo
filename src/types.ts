/** Shared types for the Daily YouTube Summary Worker */

export interface Video {
  /** YouTube video ID */
  id: string;
  /** Video title */
  title: string;
  /** Video description */
  description: string;
  /** ISO 8601 string from YouTube API. Use `new Date(video.publishedAt)` for date comparison. */
  publishedAt: string;
  /** YouTube channel ID */
  channelId: string;
  /** Channel display name */
  channelTitle: string;
  /** Thumbnail URLs */
  thumbnails: {
    default?: { url: string };
  };
}

export interface Channel {
  /** YouTube channel ID */
  id: string;
  /** Display name */
  title: string;
}

export interface DigestResult {
  /** Number of channels checked */
  channelsChecked: number;
  /** Total videos found across all channels */
  totalVideos: number;
  /** Videos that were new (not previously processed) */
  newVideos: number;
  /** Number of per-video summaries generated */
  summariesGenerated: number;
  /** Whether the email was sent */
  emailSent: boolean;
  /** Error message if something went wrong */
  error?: string;
}
