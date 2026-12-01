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
    constructor(message: string, code?: string, status?: number);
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
/** Did the person use two-step sign-in at Integrata (authenticator or recovery code)? */
export declare const usedTwoStep: (who: Pick<IntegrataIdentity, "amr">) => boolean;
/**
 * Linking a workspace to the company the administrator signed in with: only owners and administrators of the Integrata
 * company may. Returns the company. The product checks that no other workspace has it and stores `org.id`.
 */
export declare function companyToLink(who: IntegrataIdentity): {
    id: string;
    name: string;
    role: "OWNER" | "ADMIN" | "MEMBER";
};
/**
 * Finds the workspace and the user for someone who signed in with Integrata. People are matched by their Integrata
 * account (`sub`) once linked, else the first time by their confirmed email address (never taking over a user already
 * linked to another account). Nobody is created: people are still added to the workspace by its administrators.
 * A workspace that requires two-step sign-in accepts only sign-ins done with two-step at Integrata.
 */
export declare function matchIntegrataUser<W, U>(who: IntegrataIdentity, p: {
    /** The product's name, for messages ("isn't linked to a VendorGate workspace"). */
    product: string;
    workspaceFor: (orgId: string) => Promise<W | undefined>;
    userBySub: (w: W, sub: string) => Promise<U | undefined>;
    userByEmail: (w: W, email: string) => Promise<U | undefined>;
    subOf: (u: U) => string | null | undefined;
    /** Store `sub` on the user (first sign-in). */
    link: (w: W, u: U, sub: string) => Promise<void>;
    disabled: (u: U) => boolean;
    requiresTwoStep: (w: W) => boolean | Promise<boolean>;
    /** Called with the reason when the sign-in is refused after the workspace is known (for the audit log). */
    refused?: (w: W, reason: 'no user' | 'disabled' | 'two-step') => Promise<void>;
}): Promise<{
    workspace: W;
    user: U;
}>;
