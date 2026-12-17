// API client: JSON over /api/v1 with the Bearer session token (DESIGN.md Section 4).
// Errors come back as ApiError with the server's { code, message, details }.

const BASE = '/api/v1';
const TOKEN_KEY = 'dabba.sessionToken';

export class ApiError extends Error {
  constructor(status, { code = 'INTERNAL', message = 'Something went wrong', details = {} } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let onUnauthenticated = () => {};

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY)),
};

/** Called on any 401, so the auth context can drop the session. */
export function setUnauthenticatedHandler(fn) {
  onUnauthenticated = fn;
}

export async function request(method, path, { body, query, form, signal } = {}) {
  const url = new URL(BASE + path, window.location.origin);
  for (const [k, v] of Object.entries(query ?? {})) if (v !== undefined && v !== null) url.searchParams.set(k, v);
  const headers = { Accept: 'application/json' };
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(url, { method, headers, body: payload, signal });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError(0, { code: 'NETWORK', message: 'No connection. Please try again.' });
  }
  const isJson = (res.headers.get('content-type') ?? '').includes('application/json');
  const data = isJson ? await res.json() : null;
  if (!res.ok) {
    if (res.status === 401) onUnauthenticated();
    throw new ApiError(res.status, data?.error);
  }
  return data;
}

/** Download a CSV export (FIN Q-29 default) with the session token, saved under `filename`. */
export async function downloadCsv(path, query, filename) {
  const url = new URL(BASE + path, window.location.origin);
  for (const [k, v] of Object.entries({ ...query, format: 'csv' })) if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v);
  const token = tokenStore.get();
  const res = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) {
    if (res.status === 401) onUnauthenticated();
    const data = (res.headers.get('content-type') ?? '').includes('application/json') ? await res.json() : null;
    throw new ApiError(res.status, data?.error);
  }
  const href = URL.createObjectURL(await res.blob());
  const a = Object.assign(document.createElement('a'), { href, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(href);
}

export const api = {
  get: (path, opts) => request('GET', path, opts),
  post: (path, body, opts) => request('POST', path, { ...opts, body }),
  put: (path, body, opts) => request('PUT', path, { ...opts, body }),
  patch: (path, body, opts) => request('PATCH', path, { ...opts, body }),
  delete: (path, opts) => request('DELETE', path, opts),
  upload: (file) => {
    const form = new FormData();
    form.append('file', file);
    return request('POST', '/uploads', { form });
  },
};

export default api;
