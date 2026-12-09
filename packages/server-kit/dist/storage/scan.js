/** Virus scan with ClamAV (clamd INSTREAM over TCP — no extra dependency). */
import net from 'node:net';
/** Scan bytes with clamd. Resolves clean / infected; rejects when the scanner can't be reached or answers oddly. */
export async function scanBuffer(buf, opts) {
    const timeoutMs = opts.timeoutMs ?? 15_000;
    return new Promise((resolve, reject) => {
        const sock = net.createConnection({ host: opts.host, port: opts.port });
        let reply = '';
        sock.setTimeout(timeoutMs, () => { sock.destroy(); reject(new Error('ClamAV timed out')); });
        sock.on('error', reject);
        sock.on('data', (d) => { reply += d.toString(); });
        sock.on('end', () => {
            const r = reply.replace(/\0/g, '').trim();
            if (/OK$/.test(r))
                resolve({ clean: true });
            else if (/FOUND$/.test(r))
                resolve({ clean: false, signature: r.replace(/^stream:\s*/, '').replace(/\s*FOUND$/, '') });
            else
                reject(new Error(`ClamAV: ${r || 'no reply'}`));
        });
        sock.on('connect', () => {
            sock.write('zINSTREAM\0');
            for (let o = 0; o < buf.length; o += 64 * 1024) {
                const chunk = buf.subarray(o, o + 64 * 1024);
                const len = Buffer.alloc(4);
                len.writeUInt32BE(chunk.length, 0);
                sock.write(len);
                sock.write(chunk);
            }
            sock.write(Buffer.alloc(4)); // zero-length chunk = end of stream
        });
    });
}
/** VendorGate's earlier name and argument order. */
export const clamScan = (buf, host, port, timeoutMs) => scanBuffer(buf, { host, port, timeoutMs });
