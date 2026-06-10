import { beforeEach, describe, expect, it, vi } from 'vitest';
import { runDigest } from './digest.js';
import type { Env } from './env.js';

vi.mock('./channels.js', () => ({
  CHANNELS: [
    { id: 'UC123', title: 'Channel One' },
    { id: 'UC456', title: 'Channel Two' },
  ],
}));

vi.mock('./summarizer.js', () => ({
  createSummarizerAgent: vi.fn(() => ({})),
  generatePerVideoSummary: vi.fn(
    async (_agent, video, _transcript) => `Summary for ${video.title}`,
  ),
  generateDailyDigest: vi.fn(async (_agent, videos, summaries) => {
    const items = videos
      .map((v: { id: string }) => `<li>${summaries.get(v.id)}</li>`)
      .join('');
    return `<h1>Daily Digest</h1><ul>${items}</ul>`;
  }),
}));

function createMockEnv(): Env {
  const store = new Map<string, string>();
  return {
    OPENROUTER_API_KEY: 'test-openrouter-key',
    YOUTUBE_API_KEY: 'test-youtube-key',
    RESEND_API_KEY: 'test-resend-key',
    TARGET_EMAIL: 'test@example.com',
    TRIGGER_SECRET: 'test-secret',
    KV_VIDEOS: {
      get: vi.fn(async (_key: string) => store.get('processed_videos') ?? null),
      put: vi.fn(
        async (
          _key: string,
          value: string,
          _options?: { expirationTtl?: number },
        ) => {
          store.set('processed_videos', value);
        },
      ),
      // biome-ignore lint/suspicious/noExplicitAny: minimal KV mock
    } as any,
  };
}

/** Create a mock fetch that returns channel-specific responses */
function createMockFetch() {
  return vi.fn(async (url: string | URL | Request): Promise<Response> => {
    const urlStr = url.toString();

    // YouTube Data API — return videos based on channelId param
    if (urlStr.includes('www.googleapis.com/youtube/v3/search')) {
      const channelId = new URL(urlStr).searchParams.get('channelId');
      const items =
        channelId === 'UC123'
          ? [
              {
                id: { videoId: 'ch1_vid001' },
                snippet: {
                  title: 'Channel One Video',
                  description: 'First channel video',
                  publishedAt: '2026-06-10T10:00:00Z',
                  channelId: 'UC123',
                  channelTitle: 'Channel One',
                  thumbnails: {},
                },
              },
              {
                id: { videoId: 'ch1_vid002' },
                snippet: {
                  title: 'Channel One Second',
                  description: 'Another video',
                  publishedAt: '2026-06-10T11:00:00Z',
                  channelId: 'UC123',
                  channelTitle: 'Channel One',
                  thumbnails: {},
                },
              },
            ]
          : [
              {
                id: { videoId: 'ch2_vid003' },
                snippet: {
                  title: 'Channel Two Video',
                  description: 'Second channel video',
                  publishedAt: '2026-06-10T12:00:00Z',
                  channelId: 'UC456',
                  channelTitle: 'Channel Two',
                  thumbnails: {},
                },
              },
            ];
      return new Response(JSON.stringify({ items }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }

    // YouTube Transcript API
    if (urlStr.includes('youtubetranscript.com/api')) {
      return new Response(
        JSON.stringify({
          transcript: [
            { text: 'Hello', start: 0, duration: 5 },
            { text: 'world', start: 5, duration: 4 },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }

    // Resend API
    if (urlStr.includes('api.resend.com')) {
      return new Response(JSON.stringify({ id: 'email_123' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }

    return new Response('Not found', { status: 404 });
  });
}

beforeEach(() => {
  vi.restoreAllMocks();
});

describe('runDigest (E2E)', () => {
  it('completes full pipeline with new videos', async () => {
    globalThis.fetch = createMockFetch() as unknown as typeof globalThis.fetch;
    const env = createMockEnv();
    const result = await runDigest(env);

    expect(result.channelsChecked).toBe(2);
    expect(result.totalVideos).toBe(3);
    expect(result.newVideos).toBe(3);
    expect(result.summariesGenerated).toBe(3);
    expect(result.emailSent).toBe(true);
    expect(result.error).toBeUndefined();
  });

  it('handles empty YouTube results', async () => {
    globalThis.fetch = vi.fn(
      async () =>
        new Response(JSON.stringify({ items: [] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
    ) as unknown as typeof globalThis.fetch;

    const env = createMockEnv();
    const result = await runDigest(env);

    expect(result.channelsChecked).toBe(2);
    expect(result.totalVideos).toBe(0);
    expect(result.newVideos).toBe(0);
    expect(result.emailSent).toBe(false);
  });

  it('deduplicates already-processed videos', async () => {
    globalThis.fetch = createMockFetch() as unknown as typeof globalThis.fetch;
    const env = createMockEnv();

    // Pre-populate KV with one processed video (from channel 2)
    await env.KV_VIDEOS.put('processed_videos', 'ch2_vid003');

    const result = await runDigest(env);

    expect(result.totalVideos).toBe(3);
    expect(result.newVideos).toBe(2); // ch2_vid003 is filtered out
    expect(result.summariesGenerated).toBe(2);
    expect(result.emailSent).toBe(true);
  });

  it('handles YouTube API errors gracefully', async () => {
    globalThis.fetch = vi.fn(async () => {
      throw new Error('API quota exceeded');
    }) as unknown as typeof globalThis.fetch;

    const env = createMockEnv();
    const result = await runDigest(env);

    expect(result.channelsChecked).toBe(2);
    expect(result.totalVideos).toBe(0);
    expect(result.newVideos).toBe(0);
    expect(result.emailSent).toBe(false);
  });

  it('does not mark videos processed if email fails', async () => {
    globalThis.fetch = createMockFetch() as unknown as typeof globalThis.fetch;
    const env = createMockEnv();

    const putSpy = vi.spyOn(env.KV_VIDEOS, 'put');

    // Make the Resend endpoint fail
    globalThis.fetch = vi.fn(async (url: string | URL | Request) => {
      const urlStr = url.toString();
      if (urlStr.includes('api.resend.com')) {
        return new Response('Rate limited', { status: 429 });
      }
      const defaultMock = createMockFetch();
      return defaultMock(url);
    }) as unknown as typeof globalThis.fetch;

    const result = await runDigest(env);

    expect(result.emailSent).toBe(false);
    expect(result.newVideos).toBe(3);
    // KV should NOT have been called (email failed)
    expect(putSpy).not.toHaveBeenCalled();
  });
});
