export interface ScanResult {
    clean: boolean;
    signature?: string;
}
/** Scan bytes with clamd. Resolves clean / infected; rejects when the scanner can't be reached or answers oddly. */
export declare function scanBuffer(buf: Buffer, opts: {
    host: string;
    port: number;
    timeoutMs?: number;
}): Promise<ScanResult>;
/** VendorGate's earlier name and argument order. */
export declare const clamScan: (buf: Buffer, host: string, port: number, timeoutMs?: number) => Promise<ScanResult>;
