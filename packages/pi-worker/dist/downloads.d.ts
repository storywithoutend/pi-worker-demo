/**
 * Signed download URLs backed by R2.
 *
 * Store files → get time-limited signed URLs.
 * Serve download requests → verify signature + stream from R2.
 */
export interface StoreOptions {
    /** MIME type. Default: application/octet-stream */
    contentType?: string;
    /** Download filename. Default: derived from key. */
    filename?: string;
    /** TTL in seconds. Default: 1800 (30 min). */
    ttl?: number;
}
export interface DownloadHandler {
    /**
     * Store a file in R2 and return a signed download URL.
     */
    store: (key: string, data: string | ArrayBuffer | Uint8Array | ReadableStream, options?: StoreOptions) => Promise<string>;
    /**
     * Generate a signed download URL for a key that already exists in R2.
     * Does not write anything — just signs.
     */
    sign: (key: string, options?: StoreOptions) => Promise<string>;
    /**
     * Handle an incoming request. If it's a valid signed download request,
     * returns the file as a Response. Otherwise returns null.
     */
    serve: (request: Request) => Promise<Response | null>;
}
/**
 * Create a download handler backed by R2 with HMAC-signed URLs.
 *
 * @param bucket - R2 bucket for file storage
 * @param secret - Secret key for HMAC signing
 * @param basePath - URL path prefix for downloads. Default: "/download/"
 *
 * @example
 * ```ts
 * const downloads = createDownloadHandler(env.FILES, env.DOWNLOAD_SECRET);
 *
 * // Store and get URL
 * const url = await downloads.store("outputs/result.gif", gifBytes, {
 *   contentType: "image/gif",
 * });
 *
 * // Serve downloads (in your fetch handler)
 * const served = await downloads.serve(request);
 * if (served) return served;
 * ```
 */
export declare function createDownloadHandler(bucket: R2Bucket, secret: string, basePath?: string): DownloadHandler;
