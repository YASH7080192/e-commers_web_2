export const API = '/api';
export class ApiError extends Error {
  constructor(message: string, public readonly status: number) { super(message); this.name = 'ApiError'; }
}
export function authHeaders(): Record<string,string> { const token = localStorage.getItem('pjpw_token'); return token ? { Authorization: `Bearer ${token}` } : {}; }
export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('Content-Type', 'application/json');
  for (const [key, value] of Object.entries(authHeaders())) headers.set(key, value);
  const response = await fetch(`${API}${path}`, { ...init, headers });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const details = Array.isArray(payload.details)
      ? payload.details.map((item: { field?: string; message?: string }) => `${item.field ? `${item.field}: ` : ''}${item.message || ''}`).filter(Boolean).join(' · ')
      : '';
    throw new ApiError(details || payload.error || 'Request complete nahi ho payi', response.status);
  }
  return payload as T;
}
