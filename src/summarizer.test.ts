import { describe, expect, it } from 'vitest';
import { buildDailyDigestPrompt, buildPerVideoPrompt } from './summarizer.js';
import type { Video } from './types.js';

const SAMPLE_VIDEO: Video = {
  id: 'abc123',
  title: 'How to Build a Worker',
  description: 'A tutorial on building Cloudflare Workers.',
  publishedAt: '2026-06-10T10:00:00Z',
  channelId: 'UC123',
  channelTitle: 'Dev Channel',
  thumbnails: {},
};

const SAMPLE_VIDEO_2: Video = {
  id: 'def456',
  title: 'TypeScript Tips',
  description: 'Advanced TypeScript patterns.',
  publishedAt: '2026-06-10T12:00:00Z',
  channelId: 'UC456',
  channelTitle: 'Dev Channel',
  thumbnails: {},
};

const SAMPLE_VIDEO_3: Video = {
  id: 'ghi789',
  title: 'Rust for Beginners',
  description: 'Getting started with Rust.',
  publishedAt: '2026-06-10T14:00:00Z',
  channelId: 'UC789',
  channelTitle: 'Rust Channel',
  thumbnails: {},
};

describe('buildPerVideoPrompt', () => {
  it('includes video title and description', () => {
    const prompt = buildPerVideoPrompt(SAMPLE_VIDEO);
    expect(prompt).toContain('How to Build a Worker');
    expect(prompt).toContain('A tutorial on building Cloudflare Workers.');
    expect(prompt).toContain('Dev Channel');
  });

  it('includes transcript when provided', () => {
    const prompt = buildPerVideoPrompt(SAMPLE_VIDEO, 'This is a transcript');
    expect(prompt).toContain('Transcript');
    expect(prompt).toContain('This is a transcript');
  });

  it('truncates long transcripts to 4000 chars', () => {
    const longTranscript = 'a'.repeat(5000);
    const prompt = buildPerVideoPrompt(SAMPLE_VIDEO, longTranscript);
    expect(prompt).toContain('a'.repeat(4000));
    expect(prompt).not.toContain('a'.repeat(4001));
  });

  it('does not include transcript section when not provided', () => {
    const prompt = buildPerVideoPrompt(SAMPLE_VIDEO);
    expect(prompt).not.toContain('Transcript');
  });
});

describe('buildDailyDigestPrompt', () => {
  it('groups videos by channel', () => {
    const videos = [SAMPLE_VIDEO, SAMPLE_VIDEO_2, SAMPLE_VIDEO_3];
    const summaries = new Map([
      ['abc123', 'A great worker tutorial.'],
      ['def456', 'Useful TypeScript patterns.'],
      ['ghi789', 'Introduction to Rust.'],
    ]);

    const prompt = buildDailyDigestPrompt(videos, summaries);

    // Both channel titles should appear
    expect(prompt).toContain('Dev Channel');
    expect(prompt).toContain('Rust Channel');

    // Dev Channel should have both videos
    const devSection = prompt.split('## Dev Channel')[1]?.split('##')[0] ?? '';
    expect(devSection).toContain('How to Build a Worker');
    expect(devSection).toContain('TypeScript Tips');

    // Rust Channel should have one video
    const rustSection =
      prompt.split('## Rust Channel')[1]?.split('##')[0] ?? '';
    expect(rustSection).toContain('Rust for Beginners');
  });

  it('includes summaries in the prompt', () => {
    const videos = [SAMPLE_VIDEO];
    const summaries = new Map([['abc123', 'A great worker tutorial.']]);

    const prompt = buildDailyDigestPrompt(videos, summaries);
    expect(prompt).toContain('A great worker tutorial.');
  });

  it('includes the date', () => {
    const videos: Video[] = [];
    const summaries = new Map<string, string>();

    const prompt = buildDailyDigestPrompt(videos, summaries);
    expect(prompt).toContain('Daily YouTube Summary');
  });

  it('handles empty video list', () => {
    const videos: Video[] = [];
    const summaries = new Map<string, string>();

    const prompt = buildDailyDigestPrompt(videos, summaries);
    expect(prompt).toBeTruthy();
  });
});
