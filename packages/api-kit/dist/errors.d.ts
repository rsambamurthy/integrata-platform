/**
 * Errors in the public API shape { error, code, details (max 20) } (§4.2). It carries `status`, `code` and `details`
 * like the server kit's HttpError, so either error handler answers it correctly.
 */
export declare class ApiError extends Error {
    status: number;
    code?: string | undefined;
    details?: unknown | undefined;
    constructor(status: number, message: string, code?: string | undefined, details?: unknown | undefined);
}
