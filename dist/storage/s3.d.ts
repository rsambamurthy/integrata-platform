import { type StorageDriver } from './drivers.js';
export interface S3Config {
    bucket: string;
    region: string;
    /** For S3-compatible stores; leave empty for AWS. */
    endpoint?: string;
    accessKeyId: string;
    secretAccessKey: string;
    forcePathStyle?: boolean;
}
export declare function s3Driver(cfg: S3Config): StorageDriver;
