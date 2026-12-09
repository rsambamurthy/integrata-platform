/** Azure Blob Storage. Downloads use short-lived read-only SAS URLs. Loaded only when selected. */
import { BlobServiceClient, BlobSASPermissions } from '@azure/storage-blob';
import { contentDisposition, safeKey, type StorageDriver } from './drivers.js';

export interface AzureConfig { connectionString: string; container: string }

export function azureDriver(cfg: AzureConfig): StorageDriver {
  const container = BlobServiceClient.fromConnectionString(cfg.connectionString).getContainerClient(cfg.container);
  let ensured = false;
  const ensure = async () => { if (!ensured) { await container.createIfNotExists(); ensured = true; } };
  return {
    name: 'azure',
    async put(key, body, contentType) { await ensure(); await container.getBlockBlobClient(safeKey(key)).uploadData(body, { blobHTTPHeaders: { blobContentType: contentType } }); },
    async get(key, { fileName, contentType, disposition, expiresInSeconds }) {
      const blob = container.getBlobClient(safeKey(key));
      const url = await blob.generateSasUrl({ permissions: BlobSASPermissions.parse('r'), expiresOn: new Date(Date.now() + (expiresInSeconds ?? 60) * 1000), contentType, contentDisposition: contentDisposition(fileName, disposition) });
      return { url };
    },
    async remove(key) { await container.deleteBlob(safeKey(key), { deleteSnapshots: 'include' }).catch(() => {}); },
    async check() { await ensure(); return `container ${cfg.container} reachable`; },
  };
}
