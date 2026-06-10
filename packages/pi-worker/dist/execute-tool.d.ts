/**
 * Generic code execution tool using Dynamic Worker Loaders.
 *
 * User code is loaded as a separate ES module (not string-interpolated
 * into the entrypoint), avoiding issues with backticks, template
 * literals, and escape sequences.
 *
 * @example
 * ```ts
 * const execute = createExecuteTool(env.LOADER, {
 *   ffmpeg: async (args: string) => { ... },
 *   ffprobe: async (path: string) => { ... },
 * });
 * ```
 */
import { type Static } from "@sinclair/typebox";
export type ExecuteToolHelpers = Record<string, (...args: any[]) => Promise<any>>;
interface WorkerLoader {
    get(id: string, cb: () => any): {
        getEntrypoint(name: string): any;
    };
}
declare const executeSchema: import("@sinclair/typebox").TObject<{
    code: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
    file: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
}>;
export interface ExecuteToolOptions {
    /** R2 bucket for reading script files. Optional if readFile is provided. */
    bucket?: R2Bucket;
    /** Custom file reader for script files (e.g. SQLite-backed filesystem). */
    readFile?: (path: string) => Promise<string | undefined>;
    /** Custom tool name. Default: "execute" */
    name?: string;
    /** Custom tool description. Auto-generated from helper names if not provided. */
    description?: string;
    /** Timeout in ms. Default: 60000 (60s). */
    timeout?: number;
    /** Optional service binding to use as the sandbox's global outbound implementation. */
    globalOutbound?: any;
    /** Optional explicit outbound binding injected into env and used to shim global fetch(). */
    outboundBinding?: any;
}
export declare function createExecuteTool(loader: WorkerLoader, helpers: ExecuteToolHelpers, options?: ExecuteToolOptions): {
    name: string;
    label: string;
    description: string;
    parameters: import("@sinclair/typebox").TObject<{
        code: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        file: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
    }>;
    execute: (_id: string, { code, file }: Static<typeof executeSchema>) => Promise<{
        content: {
            type: "text";
            text: string;
        }[];
        details: {};
    }>;
};
export {};
