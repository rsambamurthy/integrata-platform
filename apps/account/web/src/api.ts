/** The one fetch helper: JSON, the CSRF header on writes, and plain-English errors with their code. */
export class ApiError extends Error { constructor(message: string, public status: number, public code?: string) { super(message); } }

export async function api<T = any>(url: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const method = opts.method ?? (opts.body !== undefined ? 'POST' : 'GET');
  const res = await fetch(url, {
    method, credentials: 'same-origin',
    headers: { ...(method !== 'GET' ? { 'X-Requested-With': 'fetch', 'Content-Type': 'application/json' } : {}) },
    body: opts.body !== undefined ? JSON.stringify(opts.body) : method !== 'GET' ? '{}' : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error ?? 'Something went wrong. Please try again.', res.status, data.code);
  return data as T;
}

export const post = <T = any>(url: string, body: unknown = {}) => api<T>(url, { method: 'POST', body });
export const patch = <T = any>(url: string, body: unknown) => api<T>(url, { method: 'PATCH', body });
export const del = <T = any>(url: string) => api<T>(url, { method: 'DELETE' });

export interface Company { id: string; name: string; country: string | null; requireMfa: boolean; role: 'OWNER' | 'ADMIN' | 'MEMBER' }
export interface Me { id: string; name: string; email: string; verified: boolean; mfa: { enabled: boolean; required: boolean; recoveryLeft: number }; companies: Company[] }

/** Only addresses on this site are followed after sign-in. */
export const safeNext = (n: string | null | undefined) => (n && /^\/(?!\/)/.test(n) ? n : '/account');
