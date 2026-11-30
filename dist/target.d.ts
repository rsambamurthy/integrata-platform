export declare function isPrivateIp(ip: string): boolean;
export interface TargetRules {
    requireHttps?: boolean;
    allowPrivate?: boolean;
}
/** null when `raw` may be called; otherwise why not, as a reason code. */
export declare function checkTarget(raw: string, rules?: TargetRules): Promise<null | 'INVALID' | 'NOT_HTTP' | 'NOT_HTTPS' | 'PRIVATE'>;
export declare const TARGET_MESSAGES: {
    readonly INVALID: "The address is not a valid URL";
    readonly NOT_HTTP: "Only http(s) addresses can be used";
    readonly NOT_HTTPS: "The address must use https://";
    readonly PRIVATE: "The address points to a private network address";
};
