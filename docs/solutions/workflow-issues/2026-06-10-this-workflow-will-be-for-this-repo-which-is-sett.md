---
title: "This workflow will be for this repo, which is setting up a demo. That highlights how to use the repository pi-worker to deploy an agentic workflow to Cloudflare. Additionally, it is also going to demo the workflow-extensions. This is the extension that has been installed in this repo. The goal of this demo is to create a Cloudflare worker that will check my subscribed channels in YouTube and then generate a summary for the videos that are new and had been uploaded in the last 24 hours. "
date: 2026-06-10
workflowId: wf-20260610-131458
type: solution
category: workflow-issues
severity: medium
tags: [pi, worker, project, readme, documentation]
symptoms:
  - "No documentation"
  - "missing README"
  - "unarchitected project knowledge locked in workflow history"
rootCause: "Initial project scaffold focused on building the worker itself (7 phases of feature implementation: YouTube API, transcripts, AI summarization, email, KV storage, integration, model config). Documentation was deferred."
prevention: "- Include README as a deliverable in the initial plan for any demo project"
---

## Workflow Summary

**Problem:** The pi-worker demo project lacked a README — no documentation explaining what pi-worker is, how it was set up (vendored locally, not on npm), the architecture, key differences from full Pi, or the learnings from building the daily YouTube summary worker.

**Root Cause:** Initial project scaffold focused on building the worker itself (7 phases of feature implementation: YouTube API, transcripts, AI summarization, email, KV storage, integration, model config). Documentation was deferred.

**Solution:** Created comprehensive `README.md` (490 lines, ~19KB) covering:
- What pi-worker is and its four primitives (Agent, file tools, execute tool, download handler)
- How pi-worker is set up — vendored under `packages/pi-worker/`, `file:` dependency, not on npm
- Key differences from full Pi (no skills, no extensions, no TUI, no session persistence) with workarounds
- Architecture diagram and pipeline (email-before-processed pattern)
- Key learnings: model handling (`.trim() || default`, `as any` cast, manual Model construction), pipeline ordering, `Promise.allSettled`, vendoring, env vars
- Project structure (all source files, tests, and pi-worker package)
- Running locally, testing (72 tests), and deploying
- Extending the agent with custom tools (with explicit note about what's not demonstrated)
- Configuration reference and adding channels

**Quality fixes applied during verification:**
- Removed `vitest.config.ts` from project structure (doesn't exist at root)
- Added `docs/solutions/` to project structure
- Fixed license from MIT → ISC to match `package.json`
- Fixed type assertion to match source (`as const` → `as 'text'[]`)
- Added note about pi-worker's own tests in test count
- Added TypeBox peer dependency note on code example

**Prevention:**
- Include README as a deliverable in the initial plan for any demo project
- When vendoring dependencies, document the setup process explicitly
- For pi-worker projects specifically, call out the "no skills/extensions/TUI" limitations up front so readers aren't misled

**Symptoms:** No documentation, missing README, unarchitected project knowledge locked in workflow history

## See also
- [This workflow will be for this repo, which is setting up a demo. That highlights how to use the repository pi-worker to deploy an agentic workflow to Cloudflare. Additionally, it is also going to demo the workflow-extensions. This is the extension that has been installed in this repo. The goal of this demo is to create a Cloudflare worker that will check my subscribed channels in YouTube and then generate a summary for the videos that are new and had been uploaded in the last 24 hours. ](../runtime-errors/2026-06-10-this-workflow-will-be-for-this-repo-which-is-sett.md)
