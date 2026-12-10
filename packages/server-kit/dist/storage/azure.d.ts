import { type StorageDriver } from './drivers.js';
export interface AzureConfig {
    connectionString: string;
    container: string;
}
export declare function azureDriver(cfg: AzureConfig): StorageDriver;
