/**
 * Passwords: bcrypt (cost 12) — the same hashes VendorGate, Quayly and the account service already store, so accounts
 * can move between them. One strength rule for every product.
 */
import bcrypt from 'bcryptjs';
import { HttpError } from './http.js';

export const hashPassword = (p: string) => bcrypt.hash(p, 12);

/** False for a missing hash, so "no password set" and "wrong password" look the same to the caller. */
export const checkPassword = (p: string, hash: string | null | undefined) => (hash ? bcrypt.compare(p, hash) : Promise.resolve(false));

/** At least 10 characters with letters and digits, or 16+ characters of anything; at most 200. */
export function passwordProblem(p: string): string | null {
  if (p.length < 10) return 'Use at least 10 characters for your password.';
  if (p.length > 200) return 'Your password is too long.';
  if (p.length < 16 && !(/\p{L}/u.test(p) && /\d/.test(p))) return 'Use letters and numbers in your password (or at least 16 characters).';
  return null;
}

/** Throws 400 `WEAK_PASSWORD` with the reason. */
export function assertStrongPassword(p: string) {
  const problem = passwordProblem(p);
  if (problem) throw new HttpError(400, problem, undefined, 'WEAK_PASSWORD');
}
