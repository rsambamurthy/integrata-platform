/**
 * AWS S3 and S3-compatible stores (Railway buckets, Cloudflare R2, MinIO, Wasabi, DigitalOcean Spaces). Files are private;
 * downloads use short-lived signed URLs. Loaded only when selected, so products without S3 don't need the AWS SDK.
 */
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, HeadBucketCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { contentDisposition, safeKey } from './drivers.js';
export function s3Driver(cfg) {
    const client = new S3Client({ region: cfg.region, endpoint: cfg.endpoint || undefined, forcePathStyle: cfg.forcePathStyle ?? false, credentials: { accessKeyId: cfg.accessKeyId, secretAccessKey: cfg.secretAccessKey } });
    return {
        name: 's3',
        async put(key, body, contentType) {
            // AWS gets server-side encryption asked for explicitly; S3-compatible stores encrypt at rest on their own terms.
            await client.send(new PutObjectCommand({ Bucket: cfg.bucket, Key: safeKey(key), Body: body, ContentType: contentType, ServerSideEncryption: cfg.endpoint ? undefined : 'AES256' }));
        },
        async get(key, { fileName, contentType, disposition, expiresInSeconds }) {
            const url = await getSignedUrl(client, new GetObjectCommand({ Bucket: cfg.bucket, Key: safeKey(key), ResponseContentType: contentType, ResponseContentDisposition: contentDisposition(fileName, disposition) }), { expiresIn: expiresInSeconds ?? 60 });
            return { url };
        },
        async remove(key) { await client.send(new DeleteObjectCommand({ Bucket: cfg.bucket, Key: safeKey(key) })); },
        async check() { await client.send(new HeadBucketCommand({ Bucket: cfg.bucket })); return `bucket ${cfg.bucket} reachable`; },
    };
}
