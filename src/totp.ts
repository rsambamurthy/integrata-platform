/** Two-step sign-in with an authenticator app (TOTP, RFC 6238), as VendorGate does it (Integrata Standard §5.1). */
import { generateSecret, generateURI, verifySync } from 'otplib';
import QRCode from 'qrcode';

/** A new secret for a user, its otpauth:// address and a QR code image to scan. Store the secret encrypted. */
export async function newTotp(opts: { issuer: string; account: string }) {
  const secret = generateSecret();
  const otpauthUrl = generateURI({ issuer: opts.issuer, label: opts.account, secret });
  return { secret, otpauthUrl, qrDataUrl: await QRCode.toDataURL(otpauthUrl, { margin: 1, width: 200 }) };
}

/** Is this 6-digit code right for the secret (allowing 30 seconds of clock drift)? */
export function verifyTotp(secret: string | null | undefined, code: string | null | undefined) {
  if (!secret || !code || !/^\d{6}$/.test(code.trim())) return false;
  return verifySync({ secret, token: code.trim(), epochTolerance: 30 }).valid;
}
