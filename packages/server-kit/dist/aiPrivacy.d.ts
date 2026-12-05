/** The set of identifying values from any list (names, numbers, emails…); blanks and values under 4 characters are skipped. */
export declare function identifiers(...values: unknown[]): Set<string>;
/** True if any identifying value appears in the payload (as whole words; the tokens themselves don't count). */
export declare function leaks(payload: unknown, ids: Set<string>, what?: string): boolean;
/** Replace identifying values in free text with [VALUE-n] (numbered in order of appearance); `tokens` puts them back. */
export declare function pseudonymise(text: string, ids: Set<string>, tokens?: Record<string, string>): {
    text: string;
    tokens: Record<string, string>;
};
/** Put the real values back into what the AI wrote. */
export declare const reidentify: (text: string, tokens: Record<string, string>) => string;
