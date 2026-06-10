/**
 * pi-worker — Run pi-mono agents in Cloudflare Workers.
 *
 * Four primitives:
 * 1. R2-backed file tools (read, write, edit, ls) with optional prefix for tenant isolation
 * 2. Generic execute tool (run code in a Dynamic Worker Loader with injected helpers)
 * 3. Signed download URLs (store, sign, serve)
 * 4. Validation noop (wrangler alias target for ajv workaround)
 */

// Re-exports from pi-mono
export { Agent } from '@mariozechner/pi-agent-core';
export { getModel } from '@mariozechner/pi-ai';
// Signed download URLs
export {
  createDownloadHandler,
  type DownloadHandler,
  type StoreOptions,
} from './downloads.js';

// Code execution tool
export {
  createExecuteTool,
  type ExecuteToolHelpers,
  type ExecuteToolOptions,
} from './execute-tool.js';
// In-memory file tools
export {
  createMemoryEditTool,
  createMemoryLsTool,
  createMemoryReadTool,
  createMemoryTools,
  createMemoryWriteTool,
  type MemoryToolOptions,
} from './memory-tools.js';
// R2 file tools
export {
  createR2EditTool,
  createR2LsTool,
  createR2ReadTool,
  createR2WriteTool,
  fuzzyFindText,
  generateDiffString,
  normalizeForFuzzyMatch,
  type R2ToolOptions,
  // Exported for testing
  sanitizePath,
} from './r2-tools.js';
// SQLite file tools
export {
  createSqliteEditTool,
  createSqliteLsTool,
  createSqliteReadTool,
  createSqliteTools,
  createSqliteWriteTool,
  type SqliteTextFileStore,
} from './sqlite-tools.js';
