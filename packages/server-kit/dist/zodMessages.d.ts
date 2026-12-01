type Issue = {
    code?: string;
    input?: unknown;
    expected?: string;
    origin?: string;
    minimum?: number | bigint;
    maximum?: number | bigint;
    inclusive?: boolean;
    exact?: boolean;
    format?: string;
    values?: unknown[];
    validation?: string;
};
export declare function plainMessage(iss: Issue): string | undefined;
/** Install the plain-English messages (done once by the kit's index; safe to call again). */
export declare function usePlainMessages(): void;
export {};
