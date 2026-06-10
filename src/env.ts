/**
 * Environment variable and binding type declarations.
 *
 * Add secret env vars here — they're populated via:
 * - Local dev: .dev.vars (gitignored)
 * - Production: `wrangler secret put <KEY>`
 */

export interface Env {
  OPENROUTER_API_KEY: string;
  YOUTUBE_API_KEY: string;
  RESEND_API_KEY: string;
  TARGET_EMAIL: string;
  TRIGGER_SECRET: string;
  SUMMARY_MODEL?: string;
  KV_VIDEOS: KVNamespace;
}
