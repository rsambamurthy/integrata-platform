import type { Response } from 'express';
import { z } from 'zod';
import { type Logger } from '../logger.js';
import { type DriverName, type ReadOptions, type StorageDriver } from './drivers.js';
import { type FileType } from './types.js';
import type { S3Config } from './s3.js';
import type { AzureConfig } from './azure.js';
export { safeKey, localDriver, contentDisposition, type StorageDriver, type DriverName, type ReadOptions } from './drivers.js';
export { scanBuffer, clamScan, type ScanResult } from './scan.js';
export { sniffType, pdfLooksActive, cleanFileName, typesInWords, FILE_TYPES, DEFAULT_TYPES, PDF, PNG, JPEG, WEBP, HEIC, DOCX, XLSX, CSV, type FileType } from './types.js';
export type { S3Config } from './s3.js';
export type { AzureConfig } from './azure.js';
export type ScanStatus = 'CLEAN' | 'PENDING' | 'SKIPPED';
export interface StorageConfig {
    driver: DriverName;
    /** Folder for the local driver. Always set: files stored locally before a move to the cloud stay readable. */
    localDir: string;
    s3?: S3Config;
    azure?: AzureConfig;
    scan?: {
        provider: 'none' | 'clamav';
        host?: string;
        port?: number;
        timeoutMs?: number;
    };
    /** Types accepted when a caller names none (default PDF, PNG, JPG). */
    defaultTypes?: readonly string[];
    logger?: Logger;
}
/** What a stored upload is — the columns a product saves on its row. */
export interface StoredFile {
    storagePath: string;
    storageDriver: DriverName;
    mimeType: FileType;
    size: number;
    sha256: string;
    scanStatus: ScanStatus;
    fileName: string;
}
/** A checked upload not yet written (`checkUpload`), for callers that choose their own storage key. */
export type CheckedUpload = Omit<StoredFile, 'storagePath' | 'storageDriver'> & {
    ext: string;
};
export interface UploadOptions {
    /** Allowed types (default: the storage's `defaultTypes`). */
    types?: readonly string[];
    /** Largest file in bytes; bigger ones get 413 TOO_LARGE. Products usually also limit this in multer. */
    maxBytes?: number;
    /** `inline` (default): scan now and refuse an infected file. `later`: mark it PENDING and let a job call `scanBuffer`. */
    scan?: 'inline' | 'later';
    /** Keep letters of any language in the file name (default: ASCII only, as VendorGate always has). */
    unicodeNames?: boolean;
}
type StoredRef = {
    storagePath: string;
    storageDriver: string;
};
type StoredDoc = StoredRef & {
    fileName: string;
    mimeType: string;
};
export interface Storage {
    /** The driver new files are written with. */
    primary: StorageDriver;
    /** The driver a stored row names: files remember their driver, so switching drivers doesn't break old files. */
    driverFor(name: string): StorageDriver;
    status(): {
        driver: DriverName;
        scan: 'none' | 'clamav';
        bucket?: string;
    };
    check(): Promise<string>;
    checkUpload(file: {
        buffer: Buffer;
        originalname: string;
    }, opts?: UploadOptions): Promise<CheckedUpload>;
    storeUpload(tenantId: string, folder: string, file: {
        buffer: Buffer;
        originalname: string;
    }, opts?: UploadOptions): Promise<StoredFile>;
    readForDownload(doc: StoredDoc, opts?: Pick<ReadOptions, 'disposition' | 'expiresInSeconds'>): Promise<{
        stream: NodeJS.ReadableStream;
    } | {
        url: string;
    }>;
    readBytes(doc: StoredDoc): Promise<Buffer>;
    removeStored(doc: StoredRef): Promise<void>;
    sendStoredFile(res: Response, doc: StoredDoc, opts?: {
        disposition?: 'inline' | 'attachment';
    }): Promise<unknown>;
}
export declare function createStorage(cfg: StorageConfig): Promise<Storage>;
/**
 * The storage settings every product reads from its environment, as a zod shape to spread into the product's env schema:
 * `z.object({ ...storageEnvShape(), … })`. Names match VendorGate's, so its Railway variables keep working.
 */
export declare function storageEnvShape(defaults?: {
    azureContainer?: string;
    s3Region?: string;
}): {
    STORAGE_DRIVER: z.ZodDefault<z.ZodEnum<{
        local: "local";
        s3: "s3";
        azure: "azure";
    }>>;
    S3_BUCKET: z.ZodOptional<z.ZodString>;
    S3_REGION: z.ZodDefault<z.ZodString>;
    /** For Railway buckets, Cloudflare R2, MinIO, Wasabi etc. Leave empty for AWS. */
    S3_ENDPOINT: z.ZodOptional<z.ZodString>;
    S3_ACCESS_KEY_ID: z.ZodOptional<z.ZodString>;
    S3_SECRET_ACCESS_KEY: z.ZodOptional<z.ZodString>;
    S3_FORCE_PATH_STYLE: z.ZodDefault<z.ZodEnum<{
        true: "true";
        false: "false";
    }>>;
    AZURE_STORAGE_CONNECTION_STRING: z.ZodOptional<z.ZodString>;
    AZURE_STORAGE_CONTAINER: z.ZodDefault<z.ZodString>;
    /** Virus scanning: 'none' or 'clamav' (clamd over TCP). */
    SCAN_PROVIDER: z.ZodDefault<z.ZodEnum<{
        none: "none";
        clamav: "clamav";
    }>>;
    CLAMAV_HOST: z.ZodDefault<z.ZodString>;
    CLAMAV_PORT: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
};
export type StorageEnv = z.infer<z.ZodObject<ReturnType<typeof storageEnvShape>>>;
/** Settings that are missing for the chosen driver, in plain English (empty when all is well). */
export declare function storageEnvProblems(e: StorageEnv): string[];
/** Turn the environment into `createStorage` settings. */
export declare function storageConfigFromEnv(e: StorageEnv, opts: {
    localDir: string;
    defaultTypes?: readonly string[];
    logger?: Logger;
}): StorageConfig;
