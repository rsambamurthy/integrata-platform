export declare const officeAvailable: () => boolean;
/** Convert `input` (with extension `from`, e.g. "xls") to `to` (e.g. "xlsx", "pdf"); null when unavailable or it fails. */
export declare function convert(input: Buffer, from: string, to: string): Promise<Buffer | null>;
/** Word → PDF. */
export declare const toPdf: (docx: Buffer) => Promise<Buffer<ArrayBufferLike> | null>;
