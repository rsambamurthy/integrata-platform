export interface SecretBox {
    seal(plain: string): string;
    open(sealed: string): string;
    /** Whether a value looks sealed (three base64 parts). */
    isSealed(value: string): boolean;
}
/**
 * `secretBox(process.env.SECRETS_KEY, process.env.SECRETS_KEY_PREVIOUS?.split(','))`. Without a key it refuses to
 * seal or open, unless `devFallback` names a development-only key (never in production).
 */
export declare function secretBox(key: string | Buffer | undefined | null, previous?: (string | Buffer)[], opts?: {
    devFallback?: string;
}): SecretBox;
