import type { Channel, Video } from './types.js';

const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';

interface YouTubeSearchItem {
  id: { videoId: string };
  snippet: {
    title: string;
    description: string;
    publishedAt: string;
    channelId: string;
    channelTitle: string;
    thumbnails: { default?: { url: string } };
  };
}

interface YouTubeSearchResponse {
  items?: YouTubeSearchItem[];
  error?: { message: string; code: number };
}

/**
 * Fetch recent videos from a YouTube channel published after a given date.
 *
 * @param channel - The channel to fetch videos for
 * @param apiKey - YouTube Data API v3 key
 * @param since - Only return videos published after this date
 * @returns Array of Video objects
 */
export async function fetchChannelVideos(
  channel: Channel,
  apiKey: string,
  since: Date,
): Promise<Video[]> {
  const publishedAfter = since.toISOString();

  const url = new URL(`${YOUTUBE_API_BASE}/search`);
  url.searchParams.set('part', 'snippet');
  url.searchParams.set('channelId', channel.id);
  url.searchParams.set('publishedAfter', publishedAfter);
  url.searchParams.set('type', 'video');
  url.searchParams.set('order', 'date');
  url.searchParams.set('maxResults', '50');
  url.searchParams.set('key', apiKey);

  const response = await fetch(url.toString());

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(
      `YouTube API error: ${response.status} ${response.statusText}${body ? ` — ${body}` : ''}`,
    );
  }

  const data = (await response.json()) as YouTubeSearchResponse;

  if (data.error) {
    throw new Error(
      `YouTube API error: ${data.error.code} — ${data.error.message}`,
    );
  }

  if (!data.items || data.items.length === 0) {
    return [];
  }

  return data.items.map((item) => ({
    id: item.id.videoId,
    title: item.snippet.title,
    description: item.snippet.description,
    publishedAt: item.snippet.publishedAt,
    channelId: item.snippet.channelId,
    channelTitle: item.snippet.channelTitle,
    thumbnails: item.snippet.thumbnails,
  }));
}
