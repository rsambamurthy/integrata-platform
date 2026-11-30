/** A new secret for a user, its otpauth:// address and a QR code image to scan. Store the secret encrypted. */
export declare function newTotp(opts: {
    issuer: string;
    account: string;
}): Promise<{
    secret: string;
    otpauthUrl: string;
    qrDataUrl: string;
}>;
/** Is this 6-digit code right for the secret (allowing 30 seconds of clock drift)? */
export declare function verifyTotp(secret: string | null | undefined, code: string | null | undefined): boolean;
