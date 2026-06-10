---
title: "This workflow will be for this repo, which is setting up a demo. That highlights how to use the repository pi-worker to deploy an agentic workflow to Cloudflare. Additionally, it is also going to demo the workflow-extensions. This is the extension that has been installed in this repo. The goal of this demo is to create a Cloudflare worker that will check my subscribed channels in YouTube and then generate a summary for the videos that are new and had been uploaded in the last 24 hours. "
date: 2026-06-10
workflowId: wf-20260610-131458
type: solution
category: workflow-issues
severity: medium
tags: [keys, session, pi, api, verification]
symptoms:
  - "API key prefix strings (`sk-or-v1-`"
  - "`AIzaSy`"
  - "`re_`) in session JSONL files"
rootCause: "During development, the pi coding agent's conversations were logged to session files which captured tool reads of `.dev.vars` containing real API keys. Verification reports from workflow runs also captured the keys in their findings. No scrubbing process existed."
prevention: "Run `pnpm scrub` before any commit/push that includes session files. The scrub script now covers both `.pi/sessions/` and `.pi/verifications/`. Use `pnpm search -- <prefix>` to manually verify no keys remain."
---

- **Problem:** The repo contained live API keys in session logs (`.pi/sessions/` JSONL files) and verification artifacts (`.pi/verifications/` .md files) from AI workflow conversations. Additionally, 14 separate commits in git history made the repo look cluttered for a demo project.
- **Root Cause:** During development, the pi coding agent's conversations were logged to session files which captured tool reads of `.dev.vars` containing real API keys. Verification reports from workflow runs also captured the keys in their findings. No scrubbing process existed.
- **Solution:** 
  1. Created `scripts/scrub.mjs` — a prefix-based pattern matching script that detects API keys by their first 6-10 characters (`sk-or-v1-`, `AIzaSy`, `re_YMSL`, etc.) and redacts them
  2. Ran scrub on all 93 session JSONL files and verification .md files
  3. Squashed 14 commits → 1 using `git reset --soft` + `git commit --amend`
  4. Added `pnpm search` command to package.json for manual verification
  5. Cleaned up dead code in `src/digest.test.ts`
- **Prevention:** Run `pnpm scrub` before any commit/push that includes session files. The scrub script now covers both `.pi/sessions/` and `.pi/verifications/`. Use `pnpm search -- <prefix>` to manually verify no keys remain.
- **Symptoms:** API key prefix strings (`sk-or-v1-`, `AIzaSy`, `re_`) in session JSONL files

## See also
- [This workflow will be for this repo, which is setting up a demo. That highlights how to use the repository pi-worker to deploy an agentic workflow to Cloudflare. Additionally, it is also going to demo the workflow-extensions. This is the extension that has been installed in this repo. The goal of this demo is to create a Cloudflare worker that will check my subscribed channels in YouTube and then generate a summary for the videos that are new and had been uploaded in the last 24 hours. ](../runtime-errors/2026-06-10-this-workflow-will-be-for-this-repo-which-is-sett.md)
