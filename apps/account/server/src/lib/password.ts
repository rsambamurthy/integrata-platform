/** Passwords: bcrypt (cost 12), the same as VendorGate and Quayly, so their accounts can be brought across later. */
import bcrypt from 'bcryptjs';
import { HttpError } from '@integrata/server-kit';

export const hashPassword = (p: string) => bcrypt.hash(p, 12);
export const checkPassword = (p: string, hash: string | null | undefined) => (hash ? bcrypt.compare(p, hash) : Promise.resolve(false));

/** At least 10 characters, with letters and digits (or 16+ characters of anything). */
export function assertStrong(p: string) {
  if (p.length < 10) throw new HttpError(400, 'Use at least 10 characters for your password.', undefined, 'WEAK_PASSWORD');
  if (p.length < 16 && !(/[a-z]/i.test(p) && /\d/.test(p))) throw new HttpError(400, 'Use letters and numbers in your password (or at least 16 characters).', undefined, 'WEAK_PASSWORD');
  if (p.length > 200) throw new HttpError(400, 'Your password is too long.', undefined, 'WEAK_PASSWORD');
}
