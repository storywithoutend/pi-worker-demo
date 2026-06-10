import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sendSummaryEmail } from './email.js';

const SAMPLE_HTML = '<h1>Your Daily Summary</h1><p>Test content</p>';

const MOCK_ENV = {
  RESEND_API_KEY: 're_test_key',
  TARGET_EMAIL: 'user@example.com',
  OPENROUTER_API_KEY: '',
  YOUTUBE_API_KEY: '',
  TRIGGER_SECRET: '',
  // biome-ignore lint/suspicious/noExplicitAny: minimal KV mock
  KV_VIDEOS: {} as any,
};

beforeEach(() => {
  vi.restoreAllMocks();
  // Pin date to avoid flaky locale issues
  vi.useFakeTimers({ now: new Date('2026-06-10T10:00:00Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('sendSummaryEmail', () => {
  it('sends email successfully and returns sent=true with id', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ id: 'email_123' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const result = await sendSummaryEmail(MOCK_ENV, SAMPLE_HTML);

    expect(result.sent).toBe(true);
    expect(result.id).toBe('email_123');
  });

  it('returns sent=false on API error', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ error: 'Rate limit exceeded' }), {
        status: 429,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const result = await sendSummaryEmail(MOCK_ENV, SAMPLE_HTML);
    expect(result.sent).toBe(false);
    expect(result.id).toBeUndefined();
  });

  it('returns sent=false on network error', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(
      new Error('Network failure'),
    );

    const result = await sendSummaryEmail(MOCK_ENV, SAMPLE_HTML);
    expect(result.sent).toBe(false);
  });

  it('sends correct API request shape', async () => {
    let requestBody = '';
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      async (_url, _options?: RequestInit) => {
        if (_options?.body) {
          requestBody = _options.body as string;
        }
        return new Response(JSON.stringify({ id: 'email_456' }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      },
    );

    await sendSummaryEmail(MOCK_ENV, SAMPLE_HTML);

    const parsed = JSON.parse(requestBody);
    expect(parsed.from).toBe('Daily YouTube Summary <onboarding@resend.dev>');
    expect(parsed.to).toBe('user@example.com');
    expect(parsed.subject).toContain('Your Daily YouTube Summary');
    expect(parsed.html).toBe(SAMPLE_HTML);
    expect(parsed.subject).toContain('Wednesday');
  });
});
