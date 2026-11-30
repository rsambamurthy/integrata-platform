/**
 * Where a product may send data (§5.1): http(s) only; in production https only and no private, loopback or link-local
 * addresses — so a webhook or connector URL can't be pointed at the product's own internal network. On-premises
 * installations that talk to their own ERP set `allowPrivate`.
 */
import dns from 'node:dns/promises';
import net from 'node:net';

export function isPrivateIp(ip: string) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
  }
  const x = ip.toLowerCase();
  return x === '::1' || x === '::' || x.startsWith('fc') || x.startsWith('fd') || x.startsWith('fe80') || x.startsWith('::ffff:127.') || x.startsWith('::ffff:10.') || x.startsWith('::ffff:192.168.') || x.startsWith('::ffff:169.254.');
}

export interface TargetRules { requireHttps?: boolean; allowPrivate?: boolean }
const prod = () => process.env.NODE_ENV === 'production';

/** null when `raw` may be called; otherwise why not, as a reason code. */
export async function checkTarget(raw: string, rules: TargetRules = {}): Promise<null | 'INVALID' | 'NOT_HTTP' | 'NOT_HTTPS' | 'PRIVATE'> {
  let u: URL;
  try { u = new URL(raw); } catch { return 'INVALID'; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return 'NOT_HTTP';
  if ((rules.requireHttps ?? prod()) && u.protocol !== 'https:') return 'NOT_HTTPS';
  if (rules.allowPrivate ?? !prod()) return null;
  const host = u.hostname.replace(/^\[|\]$/g, '');
  const addrs = net.isIP(host) ? [host] : (await dns.lookup(host, { all: true }).catch(() => [])).map((a) => a.address);
  if (!addrs.length) return 'INVALID';
  return addrs.some(isPrivateIp) ? 'PRIVATE' : null;
}

export const TARGET_MESSAGES = {
  INVALID: 'The address is not a valid URL',
  NOT_HTTP: 'Only http(s) addresses can be used',
  NOT_HTTPS: 'The address must use https://',
  PRIVATE: 'The address points to a private network address',
} as const;
