export const TOKEN_STORAGE_KEY = 'vibe_token';

const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, headers = {}, token } = options;
  const storedToken =
    token ??
    (typeof localStorage !== 'undefined'
      ? localStorage.getItem(TOKEN_STORAGE_KEY)
      : null);

  const requestHeaders = { ...headers };
  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
  }
  if (storedToken) {
    requestHeaders.Authorization = `Bearer ${storedToken}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers: requestHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : null;

  if (!response.ok) {
    const message =
      data?.details?.[0]?.message || data?.error || 'Request failed';
    throw new ApiError(message, response.status, data?.details);
  }

  return data;
}
