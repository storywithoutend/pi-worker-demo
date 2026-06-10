/**
 * R2-backed filesystem tools for pi-mono's agent.
 *
 * All tools accept an optional `prefix` for tenant isolation — the agent
 * sees paths like "src/index.ts" but they map to R2 keys like
 * "tenant_123/src/index.ts". The prefix is invisible to the agent.
 *
 * The edit tool uses pi-mono's real algorithm: fuzzy matching with Unicode
 * normalization, BOM preservation, CRLF/LF detection, and diff generation.
 */
import { type Static } from "@sinclair/typebox";
export interface R2ToolOptions {
    /** Key prefix for tenant isolation. The agent never sees this prefix. */
    prefix?: string;
}
/** Exported for testing. */
export declare function sanitizePath(path: string): string;
declare const readSchema: import("@sinclair/typebox").TObject<{
    path: import("@sinclair/typebox").TString;
    offset: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
    limit: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
}>;
export declare function createR2ReadTool(bucket: R2Bucket, options?: R2ToolOptions): {
    name: "read";
    label: string;
    description: string;
    parameters: import("@sinclair/typebox").TObject<{
        path: import("@sinclair/typebox").TString;
        offset: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
        limit: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
    }>;
    execute: (_id: string, { path, offset, limit }: Static<typeof readSchema>) => Promise<{
        content: {
            type: "text";
            text: string;
        }[];
        details: {};
    }>;
};
declare const writeSchema: import("@sinclair/typebox").TObject<{
    path: import("@sinclair/typebox").TString;
    content: import("@sinclair/typebox").TString;
}>;
export declare function createR2WriteTool(bucket: R2Bucket, options?: R2ToolOptions): {
    name: "write";
    label: string;
    description: string;
    parameters: import("@sinclair/typebox").TObject<{
        path: import("@sinclair/typebox").TString;
        content: import("@sinclair/typebox").TString;
    }>;
    execute: (_id: string, { path, content }: Static<typeof writeSchema>) => Promise<{
        content: {
            type: "text";
            text: string;
        }[];
        details: {};
    }>;
};
export declare function normalizeForFuzzyMatch(text: string): string;
export declare function fuzzyFindText(content: string, oldText: string): {
    found: boolean;
    index: number;
    matchLength: number;
    contentForReplacement: string;
};
export declare function generateDiffString(oldContent: string, newContent: string, ctx?: number): {
    diff: string;
    firstChangedLine: number | undefined;
};
declare const editSchema: import("@sinclair/typebox").TObject<{
    path: import("@sinclair/typebox").TString;
    oldText: import("@sinclair/typebox").TString;
    newText: import("@sinclair/typebox").TString;
}>;
export declare function createR2EditTool(bucket: R2Bucket, options?: R2ToolOptions): {
    name: "edit";
    label: string;
    description: string;
    parameters: import("@sinclair/typebox").TObject<{
        path: import("@sinclair/typebox").TString;
        oldText: import("@sinclair/typebox").TString;
        newText: import("@sinclair/typebox").TString;
    }>;
    execute: (_id: string, { path, oldText, newText }: Static<typeof editSchema>) => Promise<{
        content: {
            type: "text";
            text: string;
        }[];
        details: {
            diff: string;
            firstChangedLine: number | undefined;
        };
    }>;
};
declare const lsSchema: import("@sinclair/typebox").TObject<{
    path: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
    limit: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
}>;
export declare function createR2LsTool(bucket: R2Bucket, options?: R2ToolOptions): {
    name: "ls";
    label: string;
    description: string;
    parameters: import("@sinclair/typebox").TObject<{
        path: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
        limit: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
    }>;
    execute: (_id: string, { path, limit }: Static<typeof lsSchema>) => Promise<{
        content: {
            type: "text";
            text: string;
        }[];
        details: {};
    }>;
};
export {};
