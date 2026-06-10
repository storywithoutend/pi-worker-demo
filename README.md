# Daily YouTube Summary — pi-worker Demo

> **A Cloudflare Worker that monitors YouTube channels, generates AI summaries of new videos, and emails you a daily digest — built with [pi-worker](https://github.com/qaml-ai/pi-worker).**

This repo is a **working demo** of `pi-worker`, a lightweight runtime that runs [pi-mono](https://github.com/qaml-ai/pi-mono) coding agents inside [Cloudflare Workers](https://workers.cloudflare.com/). It's meant to be studied, cloned, and adapted for your own agentic workflows on Cloudflare's edge.

---

## What It Does

Every morning at 8:00 UTC, this worker:

1. **Fetches recent videos** from configured YouTube channels (via the YouTube Data API v3)
2. **Filters out** videos that were already processed in previous runs (using KV storage)
3. **Downloads transcripts** for new videos (via the [youtubetranscript.com](https://youtubetranscript.com) API)
4. **Generates per-video summaries** using an AI agent (powered by pi-worker's Agent class)
5. **Creates a consolidated HTML digest** combining all summaries grouped by channel
6. **Emails the digest** via [Resend](https://resend.com)
7. **Marks videos as processed** (only after successful email delivery)

You can also trigger it manually:

```bash
curl -X POST https://your-worker.workers.dev/trigger \
  -H "X-Trigger-Auth: your-secret-here"
```

---

## What is pi-worker?

[pi-worker](https://github.com/qaml-ai/pi-worker) is an open-source library that lets you run **pi-mono agents** (the same agent runtime that powers the [pi coding agent](https://github.com/qaml-ai/pi-mono)) inside Cloudflare Workers. It repackages the core primitives from pi-mono (`Agent`, `getModel`, tool execution) into a form that works in Workers' stateless, edge-computing environment.

### Four Primitives

| Primitive | What it does |
|-----------|-------------|
| **`Agent`** | The core agent loop — send prompts, receive responses, execute tool calls |
| **File tools** | Read/write/edit/list files in **R2**, **in-memory**, or **SQLite** backends |
| **Execute tool** | Run arbitrary JavaScript in an isolated Dynamic Worker sandbox — useful for custom logic that needs more than just LLM calls |
| **Download handler** | Store files with signed URLs for secure, time-limited downloads |

**What this demo actually uses:** This demo primarily uses `Agent` (for summarization) and `getModel` (for model configuration). The file tools, execute tool, and download handler are not exercised here — they're available when you need to extend the agent. See [Extending the Agent](#extending-the-agent-with-custom-tools) for how they work.

---

## How pi-worker is Set Up in This Project

pi-worker is **vendored locally** — it's checked into the repo under `packages/pi-worker/` and referenced via a `file:` dependency in `package.json`:

```json
{
  "dependencies": {
    "pi-worker": "file:./packages/pi-worker"
  }
}
```

This means pi-worker is **not on npm** — you grab it from its source repository and vendor it in. The vendored copy includes a pre-built `dist/` directory, so you don't need to rebuild it. The dependency chain is:

```
your-worker
  └─ pi-worker (vendored, packages/pi-worker/)
       ├─ @mariozechner/pi-agent-core  — Agent runtime (installed from npm)
       └─ @mariozechner/pi-ai           — Model registry, streaming (installed from npm)
```

To vendor pi-worker from the original repository:

```bash
# Clone pi-worker from its source
git clone <pi-worker-repo-url> packages/pi-worker

# Install the dependency
npm install  # resolves the file: dependency
```

Once vendored, you import it just like any npm package:

```typescript
import { Agent, getModel } from 'pi-worker';
```

---

## Key Differences from a Full Pi Instance

If you're familiar with [pi](https://github.com/qaml-ai/pi-mono) — the full coding agent CLI — pi-worker is **deliberately minimal**. Here's what's different:

### What pi-worker Does NOT Have

| Feature | Full Pi | pi-worker | Workaround |
|---------|---------|-----------|------------|
| **Skills** | Built-in skill system for reusable capabilities | ❌ Not supported | Use the execute tool to run custom code, or add tool methods directly to the Agent |
| **Extensions** | Pluggable extensions (MCP servers, custom tools via extension API) | ❌ Not supported | Create custom tool functions and register them with `Agent.setTools()` |
| **TUI / CLI** | Terminal UI, interactive sessions | ❌ Not supported | Build your own UI layer (web dashboard, email reports, Slack bot, etc.) |
| **Session persistence** | Automatic session save/resume | ❌ Not supported | Manually persist `agent.state.messages` to KV, R2, or SQLite |
| **Built-in file tools** | Read/write/edit on local filesystem | ✅ R2 / In-memory / SQLite backends | Choose the backend that fits your data model |
| **Model registry** | Full registry with all providers | ✅ Same registry (from pi-ai) | Unregistered models need manual construction (see [Model Handling](#model-handling)) |

### What This Means for This Demo

In this demo, the Agent is used purely for LLM calls — sending prompts and receiving text responses. All the domain logic (fetching YouTube data, filtering, building HTML) is done in plain TypeScript outside the agent loop. We didn't need skills, extensions, or file tools for this use case.

If you needed the agent to **read files** or **execute code**, you'd add tools using `Agent.setTools()`:

```typescript
// Example: Adding a custom tool to the agent
const agent = new Agent({ ... });

agent.setTools([
  {
    name: 'search_youtube',
    description: 'Search YouTube videos by query',
    parameters: Type.Object({ query: Type.String() }),
    execute: async (_id, { query }) => {
      const videos = await searchYouTube(query);
      return { content: [{ type: 'text', text: JSON.stringify(videos) }] };
    },
  },
]);
```

For more complex execution needs (running untrusted code in a sandbox), use `createExecuteTool` from pi-worker — it launches a Dynamic Worker that can import dependencies, run external commands, or execute user-supplied scripts safely.

---

## Architecture

```
┌─────────────────────────────────────────────────────┐
│  Cloudflare Worker                                  │
│                                                     │
│  ┌──────────────┐    ┌────────────────────────┐     │
│  │ Cron Trigger  │    │ POST /trigger (manual)  │     │
│  │ 0 8 * * *    │    │ X-Trigger-Auth header   │     │
│  └──────┬───────┘    └───────────┬────────────┘     │
│         └──────────┬────────────┘                   │
│                    ▼                                │
│          ┌─────────────────┐                        │
│          │   runDigest()   │                        │
│          │  (src/digest.ts)│                        │
│          └────┬────────────┘                        │
│               │                                     │
│     ┌─────────┼─────────┬──────────┬──────┐        │
│     ▼         ▼         ▼          ▼      ▼        │
│  YouTube   YouTube  pi-worker  Resend   KV         │
│  Data API  Transcript Agent    API     Storage     │
│  (src/     (src/     (src/     (src/   (src/       │
│  youtube.  transcript summarizer. email.  storage. │
│  ts)       .ts)      ts)       ts)     ts)         │
└─────────────────────────────────────────────────────┘
```

### Pipeline (ordered)

```
1. Fetch videos from all channels     ── parallel (Promise.allSettled)
2. Filter new videos via KV           ── dedup check
3. Fetch transcripts for new videos   ── parallel (Promise.allSettled)
4. Generate per-video summaries       ── sequential (one Agent per video)
5. Generate consolidated digest HTML  ── single Agent call
6. Send email via Resend              ── gate: only if email succeeds → mark processed
7. Mark videos as processed in KV     ── only after email confirms delivery
```

**Key design decision:** Step 6 (email) happens **before** step 7 (mark processed). This prevents data loss — if sending the email fails, the videos won't be marked as processed, so the next run will retry them.

---

## Key Learnings

### Model Handling

pi-worker uses pi-ai's `getModel()` to look up model configurations from a built-in registry. But not every model slug is in that registry — especially custom or newer models available through OpenRouter.

**The pattern we use** (from `src/summarizer.ts`):

```typescript
export function createSummarizerAgent(apiKey: string, modelId?: string): Agent {
  const id = modelId?.trim() || 'deepseek/deepseek-v3.2-exp';

  // Try built-in registry first
  const registered = getModel('openrouter', id as any);

  // If not found, construct manually — OpenRouter is OpenAI-compatible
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
      systemPrompt: '...',
      model,
      thinkingLevel: 'off',
    },
    getApiKey: async () => apiKey,
  });
}
```

**Three gotchas to remember:**

1. **Use `.trim() || default`, not `??`** — An empty string from an env var like `SUMMARY_MODEL=""` passes through `??` but is caught by `.trim() || default`. This is safer because Cloudflare Workers often initialize env vars as empty strings.
2. **Cast with `as any`** — `getModel()` has a strict union type for known model IDs. When using custom models, TypeScript will complain. The `as any` cast is the accepted workaround (same pattern used in pi-worker's own examples).
3. **Manual model construction** — If `getModel()` returns `undefined`, the Agent will throw `"No model configured"`. Always have a fallback that constructs a `Model` object manually with the correct `api`, `provider`, and `baseUrl`.

### Pipeline Ordering: Email Before Mark Processed

This is the most important reliability pattern in this demo:

```typescript
// ✅ Correct: email first, then mark processed
const emailResult = await sendSummaryEmail(env, digestHtml);
if (emailResult.sent) {
  await markProcessed(env, newVideos.map(v => v.id));
}
```

If you mark processed before sending the email and the email fails, those videos are **permanently skipped** — they won't be included in tomorrow's digest either. **Always gate state mutations on successful delivery.**

### Parallel Fetching with Promise.allSettled

External API calls (YouTube, transcripts) are inherently unreliable. Use `Promise.allSettled` instead of `Promise.all` so a single failing channel or transcript doesn't crash the entire digest:

```typescript
const channelResults = await Promise.allSettled(
  CHANNELS.map((channel) => fetchChannelVideos(channel, apiKey, since))
);

// Gracefully handle failures per-channel
for (const result of channelResults) {
  if (result.status === 'fulfilled') {
    allVideos.push(...result.value);
  } else {
    console.error('Failed to fetch channel:', result.reason);
  }
}
```

### Vendoring Dependencies

pi-worker is vendored under `packages/pi-worker/` and referenced via `file:`. This means:

- The project is **self-contained** — no external registry dependency
- You control the version of pi-worker explicitly
- Build the package first (`cd packages/pi-worker && npm run build`) if you modify it
- The `dist/` is checked in so CI/Cloudflare can deploy without a build step

### Environment Variables

All secrets are managed through Cloudflare's `wrangler secret` commands, not in `.dev.vars` (which is gitignored):

```bash
# Local development
cp .env.example .dev.vars
# Fill in your keys...

# Production
npx wrangler secret put OPENROUTER_API_KEY
npx wrangler secret put YOUTUBE_API_KEY
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put TARGET_EMAIL
npx wrangler secret put TRIGGER_SECRET
```

Declare all env vars in `src/env.ts` with typed interfaces for type safety.

---

## Project Structure

```
daily-youtube-summary/
├── src/
│   ├── index.ts              # Worker entrypoint (fetch + cron handler)
│   ├── env.ts                # Typed Env interface for bindings
│   ├── digest.ts             # Orchestrator — runs the full pipeline
│   ├── youtube.ts            # YouTube Data API v3 client
│   ├── youtube.test.ts       # YouTube API client tests
│   ├── transcript.ts         # YouTube transcript fetcher
│   ├── transcript.test.ts    # Transcript fetcher tests
│   ├── summarizer.ts         # pi-worker Agent setup + prompt builders
│   ├── summarizer.test.ts    # Summarizer + prompt builder tests
│   ├── email.ts              # Resend email client
│   ├── email.test.ts         # Email client tests
│   ├── storage.ts            # KV dedup (get processed IDs, mark as processed)
│   ├── storage.test.ts       # KV storage tests
│   ├── digest.test.ts        # Full pipeline integration tests
│   ├── channels.ts           # Hardcoded channel list to monitor
│   └── types.ts              # Shared type definitions (Video, Channel, DigestResult)
├── packages/
│   └── pi-worker/            # Vendored pi-worker dependency
├── docs/
│   ├── plans/                # Work-in-progress plan documents
│   └── solutions/            # Documented learnings and solutions
├── .env.example              # Template for local secrets
├── wrangler.jsonc            # Cloudflare Workers config
├── tsconfig.json
└── package.json
```

---

## Running Locally

```bash
# 1. Install dependencies
npm install

# 2. Copy env template and fill in your keys
cp .env.example .dev.vars

# 3. Start dev server
npm run dev
# → http://localhost:8787

# 4. Trigger a digest
curl -X POST http://localhost:8787/trigger \
  -H "X-Trigger-Auth: your-secret-here"
```

### Testing

```bash
npm test
# 72+ tests covering all modules (youtube, transcript, summarizer,
# digest, email, storage) with mocked APIs — includes pi-worker's own tests
```

Tests use [vitest](https://vitest.dev/) with mocked `fetch` and KV backends. Each module has its own test file adjacent to the source (`src/*.test.ts`).

---

## Deploying

```bash
# First deployment
npx wrangler deploy

# Set production secrets
npx wrangler secret put OPENROUTER_API_KEY
npx wrangler secret put YOUTUBE_API_KEY
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put TARGET_EMAIL
npx wrangler secret put TRIGGER_SECRET

# Optional: override the default model
npx wrangler secret put SUMMARY_MODEL

# Subsequent deployments
npm run deploy
```

---

## Extending the Agent with Custom Tools

If you need the AI agent to do more than just respond to prompts — like searching the web, reading files from R2, or running code — pi-worker gives you three ways to do it.

> **Note:** This demo doesn't exercise these capabilities. The sections below show what pi-worker makes possible when you need to go beyond simple prompt/response.

### 1. Direct Tool Registration

Add tools directly to the Agent using `agent.setTools()`:

```typescript
import { Type } from '@sinclair/typebox'; // peer dependency of pi-worker
import { Agent } from 'pi-worker';

const agent = new Agent({ ... });

agent.setTools([
  {
    name: 'read_r2_file',
    description: 'Read a file from the R2 bucket',
    parameters: Type.Object({ path: Type.String() }),
    execute: async (_id, { path }) => {
      const obj = await myBucket.get(path);
      return {
        content: [{ type: 'text', text: await obj.text() }],
      };
    },
  },
]);
```

### 2. R2 File Tools

pi-worker ships with ready-made file tools backed by R2:

```typescript
import {
  createR2ReadTool,
  createR2WriteTool,
  createR2EditTool,
} from 'pi-worker';

agent.setTools([
  createR2ReadTool({ bucket: env.MY_BUCKET }),
  createR2WriteTool({ bucket: env.MY_BUCKET }),
  createR2EditTool({ bucket: env.MY_BUCKET }),
]);
```

### 3. Execute Tool — Sandboxed Code Execution

For running untrusted code or complex scripts, use `createExecuteTool`. It spins up an isolated Dynamic Worker sandbox with injected helper functions:

```typescript
import { createExecuteTool } from 'pi-worker';

const execute = createExecuteTool(env.LOADER, {
  ffmpeg: async (args: string) => { /* ... */ },
  search: async (query: string) => { /* ... */ },
});

agent.setTools([execute]);
```

This is useful when your agent needs to run computations, process data, or interact with tools that aren't available as simple API calls.

---

## Configuration Reference

### `wrangler.jsonc`

```jsonc
{
  "name": "daily-youtube-summary",
  "main": "src/index.ts",
  "compatibility_date": "2026-04-01",
  "triggers": {
    "crons": ["0 8 * * *"]    // Daily at 8:00 UTC
  },
  "kv_namespaces": [
    {
      "binding": "KV_VIDEOS",           // Matches env.KV_VIDEOS
      "id": "your-namespace-id",        // Production namespace
      "preview_id": "your-preview-id"   // Local dev namespace
    }
  ]
}
```

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `OPENROUTER_API_KEY` | ✅ | OpenRouter API key for AI model access |
| `YOUTUBE_API_KEY` | ✅ | YouTube Data API v3 key |
| `RESEND_API_KEY` | ✅ | Resend API key for email delivery |
| `TARGET_EMAIL` | ✅ | Email address to receive daily digests |
| `TRIGGER_SECRET` | ✅ | Shared secret for `POST /trigger` auth |
| `SUMMARY_MODEL` | ❌ | OpenRouter model ID (default: `deepseek/deepseek-v3.2-exp`) |

---

## Adding More Channels

Edit `src/channels.ts`:

```typescript
export const CHANNELS: Channel[] = [
  {
    id: 'UCLKPca3kwwd-B59HNr-_lvA',
    title: 'AI Engineer',
  },
  // Add more:
  // { id: 'UC_x5XG6zH3zGxG6zH3zGxG6zA', title: 'Your Channel' },
];
```

Find a channel's ID by visiting its YouTube page — the URL contains `/channel/UC...` or `/@handle`. You can also use the YouTube Data API's `channels.list` endpoint if you have the handle.

---

## License

This project is licensed under the [ISC License](https://opensource.org/license/isc-license-txt/) (see `package.json`). pi-worker follows its own license from the [original repository](https://github.com/qaml-ai/pi-worker).