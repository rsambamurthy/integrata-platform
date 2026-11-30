/**
 * Errors in the public API shape { error, code, details (max 20) } (§4.2). It carries `status`, `code` and `details`
 * like the server kit's HttpError, so either error handler answers it correctly.
 */
export class ApiError extends Error {
    status;
    code;
    details;
    constructor(status, message, code, details) {
        super(message);
        this.status = status;
        this.code = code;
        this.details = details;
    }
}
