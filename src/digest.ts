import { CHANNELS } from './channels.js';
import { sendSummaryEmail } from './email.js';
import type { Env } from './env.js';
import { filterNewVideos, markProcessed } from './storage.js';
import {
  createSummarizerAgent,
  generateDailyDigest,
  generatePerVideoSummary,
} from './summarizer.js';
import { fetchTranscript } from './transcript.js';
import type { DigestResult, Video } from './types.js';
import { fetchChannelVideos } from './youtube.js';

/**
 * Run the daily YouTube summary digest.
 *
 * Pipeline:
 * 1. Fetch recent videos from all channels (parallel)
 * 2. Filter out already-processed videos via KV
 * 3. Fetch transcripts for new videos (parallel)
 * 4. Generate per-video summaries via AI
 * 5. Generate consolidated daily digest HTML
 * 6. Send email via Resend
 * 7. Mark videos as processed in KV (only if email sent)
 */
export async function runDigest(env: Env): Promise<DigestResult> {
  const result: DigestResult = {
    channelsChecked: 0,
    totalVideos: 0,
    newVideos: 0,
    summariesGenerated: 0,
    emailSent: false,
  };

  try {
    // ── Step 1: Fetch recent videos from all channels (parallel) ─
    const since = new Date();
    since.setDate(since.getDate() - 1); // Last 24 hours

    const channelResults = await Promise.allSettled(
      CHANNELS.map((channel) =>
        fetchChannelVideos(channel, env.YOUTUBE_API_KEY, since),
      ),
    );

    const allVideos: Video[] = [];
    for (const channelResult of channelResults) {
      if (channelResult.status === 'fulfilled') {
        allVideos.push(...channelResult.value);
      } else {
        console.error(
          '[digest] Failed to fetch channel videos:',
          channelResult.reason,
        );
      }
    }
    result.channelsChecked = CHANNELS.length;
    result.totalVideos = allVideos.length;

    // ── Step 2: Filter out already-processed videos ─────────────
    const newVideos = await filterNewVideos(env, allVideos);
    result.newVideos = newVideos.length;

    if (newVideos.length === 0) {
      return result;
    }

    // ── Step 3: Fetch transcripts for new videos (parallel) ─────
    const transcriptResults = await Promise.allSettled(
      newVideos.map((video) =>
        fetchTranscript(video.id).then(
          (text) => ({ videoId: video.id, text }) as const,
        ),
      ),
    );

    const transcripts = new Map<string, string | null>();
    for (const tResult of transcriptResults) {
      if (tResult.status === 'fulfilled') {
        transcripts.set(tResult.value.videoId, tResult.value.text);
      }
    }

    // ── Step 4: Generate per-video summaries ─────────────────────
    const summaries = new Map<string, string>();

    for (const video of newVideos) {
      try {
        const transcript = transcripts.get(video.id) ?? undefined;
        const agent = createSummarizerAgent(
          env.OPENROUTER_API_KEY,
          env.SUMMARY_MODEL,
        );
        const summary = await generatePerVideoSummary(agent, video, transcript);
        summaries.set(video.id, summary);
        result.summariesGenerated++;
      } catch (e) {
        console.error(
          `[digest] Failed to generate summary for ${video.id}:`,
          e,
        );
        summaries.set(video.id, 'Summary could not be generated.');
      }
    }

    // ── Step 5: Generate consolidated digest HTML ───────────────
    const digestAgent = createSummarizerAgent(
      env.OPENROUTER_API_KEY,
      env.SUMMARY_MODEL,
    );
    const digestHtml = await generateDailyDigest(
      digestAgent,
      newVideos,
      summaries,
    );

    // ── Step 6: Send email (BEFORE marking processed) ───────────
    const emailResult = await sendSummaryEmail(env, digestHtml);
    result.emailSent = emailResult.sent;

    // ── Step 7: Mark videos as processed (only if email sent) ───
    if (emailResult.sent) {
      await markProcessed(
        env,
        newVideos.map((v) => v.id),
      );
    }
  } catch (e) {
    console.error('[digest] Unhandled error:', e);
    result.error = e instanceof Error ? e.message : 'Unknown error';
  }

  return result;
}
