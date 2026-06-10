/**
 * SQLite-backed filesystem tools for pi-worker.
 *
 * Same interface as the in-memory and R2 tools but backed by a generic
 * async key/value store, e.g. Cloudflare Durable Object SQLite storage.
 */
import { type Static } from "@sinclair/typebox";
export interface SqliteTextFileStore {
    get(path: string): Promise<string | undefined>;
    put(path: string, content: string): Promise<void>;
    list(): Promise<string[]>;
}
declare const readSchema: import("@sinclair/typebox").TObject<{
    path: import("@sinclair/typebox").TString;
    offset: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
    limit: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
}>;
declare const writeSchema: import("@sinclair/typebox").TObject<{
    path: import("@sinclair/typebox").TString;
    content: import("@sinclair/typebox").TString;
}>;
declare const editSchema: import("@sinclair/typebox").TObject<{
    path: import("@sinclair/typebox").TString;
    oldText: import("@sinclair/typebox").TString;
    newText: import("@sinclair/typebox").TString;
}>;
declare const lsSchema: import("@sinclair/typebox").TObject<{
    path: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
}>;
export declare function createSqliteReadTool(store: SqliteTextFileStore): {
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
export declare function createSqliteWriteTool(store: SqliteTextFileStore): {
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
export declare function createSqliteEditTool(store: SqliteTextFileStore): {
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
export declare function createSqliteLsTool(store: SqliteTextFileStore): {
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
export declare function createSqliteTools(store: SqliteTextFileStore): ({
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
