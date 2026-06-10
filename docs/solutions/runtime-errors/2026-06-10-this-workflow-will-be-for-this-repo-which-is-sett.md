---
title: "This workflow will be for this repo, which is setting up a demo. That highlights how to use the repository pi-worker to deploy an agentic workflow to Cloudflare. Additionally, it is also going to demo the workflow-extensions. This is the extension that has been installed in this repo. The goal of this demo is to create a Cloudflare worker that will check my subscribed channels in YouTube and then generate a summary for the videos that are new and had been uploaded in the last 24 hours. "
date: 2026-06-10
workflowId: wf-20260610-131458
type: solution
category: runtime-errors
severity: medium
tags: [model, env, openrouter, deepseek, configured]
symptoms:
  - "`\"No model configured\"` error"
  - "model not found in registry"
  - "hardcoded model ID"
rootCause: "The model was hardcoded to `deepseek/deepseek-v4-flash` via `getModel('openrouter', 'deepseek/deepseek-v4-flash' as any)`, but this model ID doesn't exist in pi-ai's built-in model registry. `getModel()` returned `undefined`, causing the Agent to throw \"No model configured\"."
prevention: "- Use `modelId?.trim() || default` instead of `??` for env vars to handle empty strings"
---

## Workflow Summary

**Problem:** `POST /trigger` returned `{"error":"No model configured"}` — the AI summary agent couldn't find a model to use.

**Root Cause:** The model was hardcoded to `deepseek/deepseek-v4-flash` via `getModel('openrouter', 'deepseek/deepseek-v4-flash' as any)`, but this model ID doesn't exist in pi-ai's built-in model registry. `getModel()` returned `undefined`, causing the Agent to throw "No model configured".

**Solution:**
1. Added `SUMMARY_MODEL` environment variable to `env.ts` for model selection
2. Modified `createSummarizerAgent` in `summarizer.ts` to:
   - Accept optional `modelId` parameter
   - Try `getModel()` first (works for registered models)
   - If not found, construct a Model object manually using `openai-completions` API with OpenRouter's base URL — works for any OpenRouter model slug
   - Use `.trim() || default` pattern to handle empty-string env vars safely
3. Passed `env.SUMMARY_MODEL` through in `digest.ts`
4. Updated `.env.example` with documentation

**Prevention:**
- Use `modelId?.trim() || default` instead of `??` for env vars to handle empty strings
- When using custom/unregistered models with pi-worker, construct a Model object with `api: 'openai-completions'`, `provider: 'openrouter'`, `baseUrl: 'https://openrouter.ai/api/v1'`
- Document model config as an env var for flexibility

**Symptoms:** `"No model configured"` error, model not found in registry, hardcoded model ID

## See also
- [This workflow will be for this repo, which is setting up a demo. That highlights how to use the repository pi-worker to deploy an agentic workflow to Cloudflare. Additionally, it is also going to demo the workflow-extensions. This is the extension that has been installed in this repo. The goal of this demo is to create a Cloudflare worker that will check my subscribed channels in YouTube and then generate a summary for the videos that are new and had been uploaded in the last 24 hours. ](../workflow-issues/2026-06-10-this-workflow-will-be-for-this-repo-which-is-sett.md)
