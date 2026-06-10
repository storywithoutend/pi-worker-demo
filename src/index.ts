import { runDigest } from './digest.js';
import type { Env } from './env.js';

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // POST /trigger — manually trigger the digest (requires X-Trigger-Auth header)
    if (request.method === 'POST' && url.pathname === '/trigger') {
      const auth = request.headers.get('X-Trigger-Auth');
      if (auth !== env.TRIGGER_SECRET) {
        return Response.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const result = await runDigest(env);
      return Response.json(result);
    }

    // GET / — status page
    return Response.json({
      status: 'ok',
      endpoints: {
        'POST /trigger':
          'Run the daily YouTube summary digest (requires X-Trigger-Auth header)',
        'GET /': 'This status page',
      },
    });
  },

  // Cron trigger — runs daily at 8:00 AM
  async scheduled(_event: ScheduledEvent, env: Env): Promise<void> {
    console.log('[cron] Starting daily YouTube summary digest...');
    const result = await runDigest(env);
    console.log('[cron] Digest complete:', JSON.stringify(result));
  },
};
