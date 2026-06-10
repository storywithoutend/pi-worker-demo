import { Agent, getModel } from 'pi-worker';
import type { Video } from './types.js';

// ── Prompt builders (exported for testing) ───────────────────────

/**
 * Build the prompt for generating a per-video summary.
 */
export function buildPerVideoPrompt(video: Video, transcript?: string): string {
  let prompt = `Summarize this YouTube video in 1-2 sentences.

Title: ${video.title}
Description: ${video.description}
Channel: ${video.channelTitle}`;

  if (transcript) {
    prompt += `\n\nTranscript:\n${transcript.slice(0, 4000)}`;
  }

  prompt +=
    '\n\nProvide a concise summary that captures the key points of the video.';

  return prompt;
}

/**
 * Build the prompt for generating a daily summary digest.
 */
export function buildDailyDigestPrompt(
  videos: Video[],
  summaries: Map<string, string>,
): string {
  const channelGroups = new Map<string, Video[]>();
  for (const video of videos) {
    const existing = channelGroups.get(video.channelTitle) ?? [];
    existing.push(video);
    channelGroups.set(video.channelTitle, existing);
  }

  let prompt =
    "Create a daily digest of today's YouTube videos grouped by channel.\n" +
    'Format the output as clean HTML with the following structure:\n' +
    '- A heading "Your Daily YouTube Summary" with the date\n' +
    '- For each channel: a channel title heading\n' +
    '- For each video: a clickable title link, the summary, and time posted\n' +
    '- A footer note at the bottom\n\n';

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  prompt += `Date: ${today}\n\n`;

  for (const [channelTitle, channelVideos] of channelGroups) {
    prompt += `## ${channelTitle}\n`;
    for (const video of channelVideos) {
      const summary = summaries.get(video.id) ?? 'No summary available.';
      const time = new Date(video.publishedAt).toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      });
      prompt += `- ${video.title} (${time}): ${summary}\n`;
    }
    prompt += '\n';
  }

  return prompt;
}

// ── Agent factory ────────────────────────────────────────────────

/**
 * Create a pi-worker Agent configured for summarization.
 *
 * @param apiKey - OpenRouter API key for model access
 * @returns A configured Agent instance
 */
export function createSummarizerAgent(apiKey: string, modelId?: string): Agent {
  const id = modelId?.trim() || 'deepseek/deepseek-v3.2-exp';

  // Try built-in registry first (works for known models)
  // biome-ignore lint/suspicious/noExplicitAny: modelId comes from env var, may not be in registry types
  const registered = getModel('openrouter', id as any);

  // If not in registry, construct manually — OpenRouter is OpenAI-compatible
  const model = registered ?? {
    id,
    name: id,
    api: 'openai-completions' as const,
    provider: 'openrouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    reasoning: true,
    input: ['text'] as 'text'[],
    cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
    contextWindow: 128000,
    maxTokens: 8192,
  };

  return new Agent({
    initialState: {
      systemPrompt:
        'You are a helpful assistant that summarizes YouTube videos and creates daily digests. ' +
        'Provide concise, accurate summaries. When creating daily digests, output valid HTML.',
      model,
      thinkingLevel: 'off',
    },
    getApiKey: async () => apiKey,
  });
}

// ── Helper ───────────────────────────────────────────────────────

/**
 * Extract the last assistant message's text content from an Agent.
 */
function extractLastAssistantText(agent: Agent): string {
  const msgs = agent.state.messages.filter((m) => m.role === 'assistant');
  const last = msgs[msgs.length - 1];
  const text = last?.content
    // biome-ignore lint/suspicious/noExplicitAny: pi-ai content union type has varying shapes
    ?.filter((c: any) => c.type === 'text')
    // biome-ignore lint/suspicious/noExplicitAny: narrows to TextContent after filter
    .map((c: any) => c.text)
    .join(' ');
  return text?.trim() || '';
}

// ── Summary generation ───────────────────────────────────────────

/**
 * Generate a 1-2 sentence summary for a single video.
 *
 * @param agent - The summarizer agent
 * @param video - The video to summarize
 * @param transcript - Optional transcript text
 * @returns The generated summary text
 */
export async function generatePerVideoSummary(
  agent: Agent,
  video: Video,
  transcript?: string,
): Promise<string> {
  const prompt = buildPerVideoPrompt(video, transcript);
  await agent.prompt(prompt);
  return extractLastAssistantText(agent) || 'Summary not available.';
}

/**
 * Generate a consolidated daily summary digest as HTML.
 *
 * @param agent - The summarizer agent
 * @param videos - All videos to include
 * @param summaries - Map of video ID → per-video summary
 * @returns HTML string of the daily digest
 */
export async function generateDailyDigest(
  agent: Agent,
  videos: Video[],
  summaries: Map<string, string>,
): Promise<string> {
  if (videos.length === 0) {
    return '<p>No new videos today.</p>';
  }

  const prompt = buildDailyDigestPrompt(videos, summaries);
  await agent.prompt(prompt);

  const html = extractLastAssistantText(agent) || '<p>No digest generated.</p>';
  if (!html.includes('<')) {
    return `<p>${html}</p>`;
  }

  return html;
}
