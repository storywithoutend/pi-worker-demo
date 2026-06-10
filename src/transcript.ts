/**
 * Fetch captions/transcripts for a YouTube video.
 *
 * Uses the unofficial YouTube Transcript API.
 * Returns null if no transcript is available or on any error.
 */

interface TranscriptSegment {
  text: string;
  start: number;
  duration: number;
}

interface TranscriptResponse {
  transcript?: TranscriptSegment[];
  error?: string;
}

/**
 * Fetch the transcript text for a given YouTube video.
 *
 * @param videoId - The YouTube video ID
 * @returns The concatenated transcript text, or null if unavailable
 */
export async function fetchTranscript(videoId: string): Promise<string | null> {
  try {
    const url = `https://youtubetranscript.com/api?video_id=${videoId}`;
    const response = await fetch(url);

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as TranscriptResponse;

    if (data.error || !data.transcript || data.transcript.length === 0) {
      return null;
    }

    // Concatenate all segments into a single text block
    return data.transcript.map((segment) => segment.text).join(' ');
  } catch {
    return null;
  }
}
