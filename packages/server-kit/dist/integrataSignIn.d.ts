export declare const PENDING_COOKIE = "ig_signin";
export interface IntegrataSignInOptions {
    /** The account service, e.g. https://account.integratatech.ai */
    issuer: string;
    clientId: string;
    clientSecret: string;
    /** The product's callback address, registered with the account service. */
    redirectUri: string;
    /** Where the account service sends people after signing out of Integrata from the product. */
    postLogoutRedirectUri?: string;
    /** Only for local development and tests (http:// issuer). */
    allowInsecure?: boolean;
}
/** Who signed in, and for which company (the workspace link). */
export interface IntegrataIdentity {
    sub: string;
    email: string;
    emailVerified: boolean;
    name: string;
    /** The company chosen for this product (absent when the person has no company). */
    org?: {
        id: string;
        name: string;
        role: 'OWNER' | 'ADMIN' | 'MEMBER';
    };
    /** How the person signed in: pwd, otp (authenticator), mfa (recovery code). */
    amr: string[];
    /** Keep it to sign out of Integrata later (logoutUrl). */
    idToken: string;
}
export declare class IntegrataSignInError extends Error {
    code: string;
    status: number;
    constructor(message: string, code?: string);
}
export declare function integrataSignIn(opts: IntegrataSignInOptions): {
    /**
     * The address to send the browser to, and the sealed `pending` value to keep in a short-lived cookie.
     * `switchCompany` asks the person to choose the company again; `loginHint` fills in the email address.
     */
    start(o?: {
        next?: string;
        switchCompany?: boolean;
        loginHint?: string;
    }): Promise<{
        url: string;
        pending: string;
    }>;
    /** Checks the answer (state, nonce, PKCE, ID token) and says who signed in. `next` is what start() was given. */
    finish(callbackUrl: URL, pending: string | undefined): Promise<IntegrataIdentity & {
        next?: string;
    }>;
    /** Signing out of the product can also sign the person out of Integrata (and so every other product). */
    logoutUrl(o?: {
        idToken?: string;
    }): Promise<string>;
};
export type IntegrataSignIn = ReturnType<typeof integrataSignIn>;
