import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Env } from './env.js';
import {
  filterNewVideos,
  getProcessedVideoIds,
  markProcessed,
} from './storage.js';
import type { Video } from './types.js';

/**
 * Create a mock KV namespace backed by a Map.
 */
function createMockKV(): {
  get: ReturnType<typeof vi.fn>;
  put: ReturnType<typeof vi.fn>;
  store: Map<string, string>;
} {
  const store = new Map<string, string>();
  return {
    store,
    get: vi.fn(async (key: string) => store.get(key) ?? null),
    put: vi.fn(
      async (
        key: string,
        value: string,
        _options?: { expirationTtl?: number },
      ) => {
        store.set(key, value);
      },
    ),
  };
}

function createMockEnv(kv: ReturnType<typeof createMockKV>): Env {
  return {
    OPENROUTER_API_KEY: '',
    YOUTUBE_API_KEY: '',
    RESEND_API_KEY: '',
    TARGET_EMAIL: '',
    TRIGGER_SECRET: '',
    KV_VIDEOS: kv as unknown as Env['KV_VIDEOS'],
  };
}

const SAMPLE_VIDEOS: Video[] = [
  {
    id: 'abc123',
    title: 'Video 1',
    description: 'First video',
    publishedAt: '2026-06-10T10:00:00Z',
    channelId: 'UC1',
    channelTitle: 'Channel 1',
    thumbnails: {},
  },
  {
    id: 'def456',
    title: 'Video 2',
    description: 'Second video',
    publishedAt: '2026-06-10T11:00:00Z',
    channelId: 'UC1',
    channelTitle: 'Channel 1',
    thumbnails: {},
  },
  {
    id: 'ghi789',
    title: 'Video 3',
    description: 'Third video',
    publishedAt: '2026-06-10T12:00:00Z',
    channelId: 'UC2',
    channelTitle: 'Channel 2',
    thumbnails: {},
  },
];

beforeEach(() => {
  vi.restoreAllMocks();
});

describe('getProcessedVideoIds', () => {
  it('returns empty set when no processed videos', async () => {
    const mockKV = createMockKV();
    const env = createMockEnv(mockKV);

    const result = await getProcessedVideoIds(env);
    expect(result).toBeInstanceOf(Set);
    expect(result.size).toBe(0);
  });

  it('returns parsed set from stored CSV', async () => {
    const mockKV = createMockKV();
    mockKV.store.set('processed_videos', 'abc123,def456');
    const env = createMockEnv(mockKV);

    const result = await getProcessedVideoIds(env);
    expect(result.has('abc123')).toBe(true);
    expect(result.has('def456')).toBe(true);
    expect(result.has('ghi789')).toBe(false);
  });

  it('handles single-entry CSV', async () => {
    const mockKV = createMockKV();
    mockKV.store.set('processed_videos', 'abc123');
    const env = createMockEnv(mockKV);

    const result = await getProcessedVideoIds(env);
    expect(result.size).toBe(1);
    expect(result.has('abc123')).toBe(true);
  });
});

describe('markProcessed', () => {
  it('stores video IDs as CSV', async () => {
    const mockKV = createMockKV();
    const env = createMockEnv(mockKV);

    await markProcessed(env, ['abc123', 'def456']);

    expect(mockKV.put).toHaveBeenCalledWith(
      'processed_videos',
      'abc123,def456',
      expect.objectContaining({ expirationTtl: 86400 }),
    );
  });

  it('merges with existing IDs', async () => {
    const mockKV = createMockKV();
    mockKV.store.set('processed_videos', 'abc123');
    const env = createMockEnv(mockKV);

    await markProcessed(env, ['def456']);

    const stored = mockKV.store.get('processed_videos');
    const ids = stored?.split(',') ?? [];
    expect(ids).toContain('abc123');
    expect(ids).toContain('def456');
    expect(ids).toHaveLength(2);
  });

  it('does nothing for empty array', async () => {
    const mockKV = createMockKV();
    const env = createMockEnv(mockKV);

    await markProcessed(env, []);
    expect(mockKV.put).not.toHaveBeenCalled();
  });
});

describe('filterNewVideos', () => {
  it('returns all videos when none are processed', async () => {
    const mockKV = createMockKV();
    const env = createMockEnv(mockKV);

    const result = await filterNewVideos(env, SAMPLE_VIDEOS);
    expect(result).toHaveLength(3);
  });

  it('filters out already-processed videos', async () => {
    const mockKV = createMockKV();
    mockKV.store.set('processed_videos', 'abc123');
    const env = createMockEnv(mockKV);

    const result = await filterNewVideos(env, SAMPLE_VIDEOS);
    expect(result).toHaveLength(2);
    expect(result.every((v) => v.id !== 'abc123')).toBe(true);
  });

  it('returns empty when all videos are processed', async () => {
    const mockKV = createMockKV();
    mockKV.store.set('processed_videos', 'abc123,def456,ghi789');
    const env = createMockEnv(mockKV);

    const result = await filterNewVideos(env, SAMPLE_VIDEOS);
    expect(result).toHaveLength(0);
  });
});
