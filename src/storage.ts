import type { Env } from './env.js';
import type { Video } from './types.js';

const PROCESSED_KEY = 'processed_videos';

/**
 * Get the set of already-processed video IDs from KV.
 */
export async function getProcessedVideoIds(env: Env): Promise<Set<string>> {
  try {
    const raw = await env.KV_VIDEOS.get(PROCESSED_KEY);
    if (!raw) return new Set();
    return new Set(raw.split(','));
  } catch {
    return new Set();
  }
}

/**
 * Mark video IDs as processed in KV with a 24-hour TTL.
 */
export async function markProcessed(
  env: Env,
  videoIds: string[],
): Promise<void> {
  if (videoIds.length === 0) return;
  const existing = await getProcessedVideoIds(env);
  for (const id of videoIds) {
    existing.add(id);
  }
  await env.KV_VIDEOS.put(PROCESSED_KEY, [...existing].join(','), {
    expirationTtl: 86400,
  });
}

/**
 * Filter videos to only include ones that haven't been processed yet.
 */
export async function filterNewVideos(
  env: Env,
  videos: Video[],
): Promise<Video[]> {
  const processed = await getProcessedVideoIds(env);
  return videos.filter((v) => !processed.has(v.id));
}
