import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchTranscript } from './transcript.js';

const MOCK_TRANSCRIPT_RESPONSE = {
  transcript: [
    { text: 'Hello and welcome', start: 0, duration: 5 },
    { text: 'to this video', start: 5, duration: 4 },
    { text: 'about testing transcripts.', start: 9, duration: 6 },
  ],
};

beforeEach(() => {
  vi.restoreAllMocks();
});

describe('fetchTranscript', () => {
  it('returns concatenated text for a successful fetch', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(MOCK_TRANSCRIPT_RESPONSE), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const result = await fetchTranscript('abc123');
    expect(result).toBe(
      'Hello and welcome to this video about testing transcripts.',
    );
  });

  it('returns null when no transcript exists (404)', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('Not Found', { status: 404 }),
    );

    const result = await fetchTranscript('abc123');
    expect(result).toBeNull();
  });

  it('returns null when API returns error field', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ error: 'No transcript available' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const result = await fetchTranscript('abc123');
    expect(result).toBeNull();
  });

  it('returns null when transcript array is empty', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ transcript: [] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const result = await fetchTranscript('abc123');
    expect(result).toBeNull();
  });

  it('returns null on network error', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(
      new Error('Network failure'),
    );

    const result = await fetchTranscript('abc123');
    expect(result).toBeNull();
  });

  it('constructs correct API URL', async () => {
    let requestUrl = '';
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      requestUrl = typeof url === 'string' ? url : url.toString();
      return Promise.resolve(
        new Response(JSON.stringify({ transcript: [] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      );
    });

    await fetchTranscript('xyz789');
    expect(requestUrl).toBe(
      'https://youtubetranscript.com/api?video_id=xyz789',
    );
  });
});
