export type DriverName = 'local' | 's3' | 'azure';
export interface ReadOptions {
    fileName: string;
    contentType: string;
    /** `inline` (default) opens in the browser; `attachment` downloads. */
    disposition?: 'inline' | 'attachment';
    /** Life of a signed link, in seconds (default 60). */
    expiresInSeconds?: number;
}
export interface StorageDriver {
    name: DriverName;
    put(key: string, body: Buffer, contentType: string): Promise<void>;
    /** Either a stream to pipe, or a short-lived URL to redirect the browser to. */
    get(key: string, opts: ReadOptions): Promise<{
        stream: NodeJS.ReadableStream;
    } | {
        url: string;
    }>;
    remove(key: string): Promise<void>;
    /** A short status line, or throws when the store can't be reached. */
    check(): Promise<string>;
}
/** Keys look like tenantId/folder/uuid.pdf — anything that could escape the folder is refused. */
export declare function safeKey(key: string): string;
/** `inline; filename="…"` with the name URL-encoded, so no quote or newline can break the header. */
export declare const contentDisposition: (fileName: string, disposition?: "inline" | "attachment") => string;
export declare function localDriver(dir: string): StorageDriver;
