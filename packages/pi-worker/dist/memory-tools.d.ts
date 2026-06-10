/**
 * In-memory filesystem tools for pi-mono's agent.
 *
 * Same interface as R2 tools but backed by a Map<string, string>.
 * Fast, strongly consistent, zero cost. Files don't survive Worker restarts.
 *
 * Uses the same path sanitization and edit algorithm as the R2 tools.
 */
import { type Static } from "@sinclair/typebox";
export interface MemoryToolOptions {
    /** Key prefix. The agent never sees this prefix. */
    prefix?: string;
}
declare const readSchema: import("@sinclair/typebox").TObject<{
    path: import("@sinclair/typebox").TString;
    offset: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
    limit: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
}>;
export declare function createMemoryReadTool(files: Map<string, string>, options?: MemoryToolOptions): {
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
export declare function createMemoryWriteTool(files: Map<string, string>, options?: MemoryToolOptions): {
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
declare const editSchema: import("@sinclair/typebox").TObject<{
    path: import("@sinclair/typebox").TString;
    oldText: import("@sinclair/typebox").TString;
    newText: import("@sinclair/typebox").TString;
}>;
export declare function createMemoryEditTool(files: Map<string, string>, options?: MemoryToolOptions): {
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
}>;
export declare function createMemoryLsTool(files: Map<string, string>, options?: MemoryToolOptions): {
    name: "ls";
    label: string;
    description: string;
    parameters: import("@sinclair/typebox").TObject<{
        path: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
    }>;
    execute: (_id: string, { path }: Static<typeof lsSchema>) => Promise<{
        content: {
            type: "text";
            text: string;
        }[];
        details: {};
    }>;
};
/**
 * Create all four in-memory file tools at once.
 */
export declare function createMemoryTools(files: Map<string, string>, options?: MemoryToolOptions): ({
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
} | {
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
} | {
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
} | {
    name: "ls";
    label: string;
    description: string;
    parameters: import("@sinclair/typebox").TObject<{
        path: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
    }>;
    execute: (_id: string, { path }: Static<typeof lsSchema>) => Promise<{
        content: {
            type: "text";
            text: string;
        }[];
        details: {};
    }>;
})[];
export {};
