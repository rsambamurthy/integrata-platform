/**
 * File types every Integrata product may store, recognised from the file's first bytes (the browser-supplied type and the
 * file name can't be trusted). A product chooses which of them it accepts.
 */
export declare const PDF = "application/pdf";
export declare const PNG = "image/png";
export declare const JPEG = "image/jpeg";
export declare const WEBP = "image/webp";
export declare const HEIC = "image/heic";
export declare const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
export declare const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
export declare const CSV = "text/csv";
export type FileType = typeof PDF | typeof PNG | typeof JPEG | typeof WEBP | typeof HEIC | typeof DOCX | typeof XLSX | typeof CSV;
/** Extension, the word used in messages, and whether a browser can show it inline. Listed in the order messages name them. */
export declare const FILE_TYPES: Record<FileType, {
    ext: string;
    label: string;
    inline: boolean;
}>;
/** What VendorGate has always accepted by default: PDF and photos of documents. */
export declare const DEFAULT_TYPES: FileType[];
/** "Word (.docx), PDF, PNG or JPG" — the accepted types named in plain English, in a fixed order. */
export declare function typesInWords(types: readonly string[]): string;
/**
 * The real type of a file from its first bytes, or null when it is none of the known types.
 * CSV has no signature, so it is only recognised when the caller passes a `.csv` file name and the bytes are plain UTF-8 text.
 */
export declare function sniffType(buf: Buffer, opts?: {
    fileName?: string;
}): FileType | null;
/** PDFs with JavaScript or auto-actions are a common malware carrier; no Integrata product needs either. */
export declare function pdfLooksActive(buf: Buffer): boolean;
/**
 * A file name that is safe to store and show: no folder parts (either slash), no control characters, no leading dots,
 * at most 120 characters; other unusual characters become "_". With `unicode`, letters and digits of any language are kept
 * (Tamil, Arabic, Chinese file names); without it only ASCII letters and digits are (VendorGate's rule).
 */
export declare function cleanFileName(name: string, opts?: {
    fallback?: string;
    unicode?: boolean;
}): string;
