import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Channel } from './types.js';
import { fetchChannelVideos } from './youtube.js';

const MOCK_CHANNEL: Channel = {
  id: 'UC123456',
  title: 'Test Channel',
};

const API_KEY = 'test-api-key';
const SINCE = new Date('2026-06-09T00:00:00Z');

const MOCK_API_RESPONSE = {
  items: [
    {
      id: { videoId: 'abc123' },
      snippet: {
        title: 'Test Video 1',
        description: 'A test video description',
        publishedAt: '2026-06-10T10:00:00Z',
        channelId: 'UC123456',
        channelTitle: 'Test Channel',
        thumbnails: {
          default: { url: 'https://example.com/thumb1.jpg' },
        },
      },
    },
    {
      id: { videoId: 'def456' },
      snippet: {
        title: 'Test Video 2',
        description: 'Another test video',
        publishedAt: '2026-06-10T12:00:00Z',
        channelId: 'UC123456',
        channelTitle: 'Test Channel',
        thumbnails: {},
      },
    },
  ],
};

beforeEach(() => {
  vi.restoreAllMocks();
});

describe('fetchChannelVideos', () => {
  it('returns parsed videos from API response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(MOCK_API_RESPONSE), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const videos = await fetchChannelVideos(MOCK_CHANNEL, API_KEY, SINCE);

    expect(videos).toHaveLength(2);
    expect(videos[0]).toEqual({
      id: 'abc123',
      title: 'Test Video 1',
      description: 'A test video description',
      publishedAt: '2026-06-10T10:00:00Z',
      channelId: 'UC123456',
      channelTitle: 'Test Channel',
      thumbnails: { default: { url: 'https://example.com/thumb1.jpg' } },
    });
    expect(videos[1].id).toBe('def456');
    expect(videos[1].thumbnails).toEqual({});
  });

  it('returns empty array when no items returned', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({}), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const videos = await fetchChannelVideos(MOCK_CHANNEL, API_KEY, SINCE);
    expect(videos).toEqual([]);
  });

  it('returns empty array when items array is empty', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ items: [] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const videos = await fetchChannelVideos(MOCK_CHANNEL, API_KEY, SINCE);
    expect(videos).toEqual([]);
  });

  it('throws on API error response (non-200)', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('Forbidden', {
        status: 403,
        statusText: 'Forbidden',
      }),
    );

    await expect(
      fetchChannelVideos(MOCK_CHANNEL, API_KEY, SINCE),
    ).rejects.toThrow('YouTube API error: 403');
  });

  it('throws on API error object in response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          error: { code: 403, message: 'quotaExceeded' },
        }),
        {
          status: 200,
          headers: { 'content-type': 'application/json' },
        },
      ),
    );

    await expect(
      fetchChannelVideos(MOCK_CHANNEL, API_KEY, SINCE),
    ).rejects.toThrow('YouTube API error: 403');
  });

  it('constructs correct API URL with parameters', async () => {
    let requestUrl = '';
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      requestUrl = typeof url === 'string' ? url : url.toString();
      return Promise.resolve(
        new Response(JSON.stringify({}), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      );
    });

    await fetchChannelVideos(MOCK_CHANNEL, API_KEY, SINCE);

    expect(requestUrl).toContain(
      'https://www.googleapis.com/youtube/v3/search',
    );
    expect(requestUrl).toContain('channelId=UC123456');
    expect(requestUrl).toContain('type=video');
    expect(requestUrl).toContain('order=date');
    expect(requestUrl).toContain('maxResults=50');
    expect(requestUrl).toContain(`key=${API_KEY}`);
    expect(requestUrl).toContain('publishedAfter=2026-06-09T00%3A00%3A00.000Z');
  });
});
