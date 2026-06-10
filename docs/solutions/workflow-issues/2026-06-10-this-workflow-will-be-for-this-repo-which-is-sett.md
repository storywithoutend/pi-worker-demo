---
title: "This workflow will be for this repo, which is setting up a demo. That highlights how to use the repository pi-worker to deploy an agentic workflow to Cloudflare. Additionally, it is also going to demo the workflow-extensions. This is the extension that has been installed in this repo. The goal of this demo is to create a Cloudflare worker that will check my subscribed channels in YouTube and then generate a summary for the videos that are new and had been uploaded in the last 24 hours. "
date: 2026-06-10
workflowId: wf-20260610-131458
type: solution
category: workflow-issues
severity: medium
tags: [search, pnpm, registry, script, package]
symptoms:
  - "package-registry-results"
  - "command-not-found"
  - "script-not-running"
rootCause: "`search` is a pnpm built-in command that searches the npm registry — it has priority over package.json scripts with the same name"
prevention: "Check `pnpm --help` before naming scripts to avoid conflicting with built-in commands (add, install, search, remove, link, list, update, audit, why, etc.)"
---

## Workflow Complete

- **Problem:** `pnpm search "pattern"` returned npm registry packages instead of running the custom grep script
- **Root Cause:** `search` is a pnpm built-in command that searches the npm registry — it has priority over package.json scripts with the same name
- **Solution:** Renamed the script from `search` to `findkeys` in package.json
- **Prevention:** Check `pnpm --help` before naming scripts to avoid conflicting with built-in commands (add, install, search, remove, link, list, update, audit, why, etc.)
- **Symptoms:** package-registry-results, command-not-found, script-not-running

## See also
- [This workflow will be for this repo, which is setting up a demo. That highlights how to use the repository pi-worker to deploy an agentic workflow to Cloudflare. Additionally, it is also going to demo the workflow-extensions. This is the extension that has been installed in this repo. The goal of this demo is to create a Cloudflare worker that will check my subscribed channels in YouTube and then generate a summary for the videos that are new and had been uploaded in the last 24 hours. ](../runtime-errors/2026-06-10-this-workflow-will-be-for-this-repo-which-is-sett.md)
