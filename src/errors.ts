/**
 * Errors in the public API shape { error, code, details (max 20) } (§4.2). It carries `status`, `code` and `details`
 * like the server kit's HttpError, so either error handler answers it correctly.
 */
export class ApiError extends Error {
  constructor(public status: number, message: string, public code?: string, public details?: unknown) { super(message); }
}
