export declare const hashPassword: (p: string) => Promise<string>;
/** False for a missing hash, so "no password set" and "wrong password" look the same to the caller. */
export declare const checkPassword: (p: string, hash: string | null | undefined) => Promise<boolean>;
/** At least 10 characters with letters and digits, or 16+ characters of anything; at most 200. */
export declare function passwordProblem(p: string): string | null;
/** Throws 400 `WEAK_PASSWORD` with the reason. */
export declare function assertStrongPassword(p: string): void;
