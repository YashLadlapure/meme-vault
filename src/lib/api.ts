import type { Folder, Meme, MemePage, User } from '../types';

// Same-origin only. The session lives in an httpOnly cookie the browser attaches itself.
const BASE = '/api';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fieldErrors: Record<string, string> = {}
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

let handleUnauthorized: () => void = () => {};
export const setUnauthorizedHandler = (fn: () => void) => {
  handleUnauthorized = fn;
};

interface RequestOptions {
  method?: string;
  json?: unknown;
  form?: FormData;
  signal?: AbortSignal;
}

interface ErrorBody {
  message?: string;
  fieldErrors?: Record<string, string>;
}

async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  // the server rejects state-changing requests that lack this header (CSRF guard)
  const headers: Record<string, string> = { 'X-Requested-With': 'fetch' };

  let body: BodyInit | undefined;
  if (opts.json !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(opts.json);
  } else if (opts.form) {
    body = opts.form;
  }

  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method: opts.method ?? 'GET',
      headers,
      body,
      credentials: 'same-origin',
      signal: opts.signal,
    });
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
    throw new ApiError('Could not reach the server. Check your connection.', 0);
  }

  const text = await res.text();
  let data: unknown = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = {};
    }
  }

  if (!res.ok) {
    const err = data as ErrorBody;
    if (res.status === 401 && !path.startsWith('/auth/')) handleUnauthorized();
    throw new ApiError(err.message ?? `Request failed (${res.status})`, res.status, err.fieldErrors);
  }
  return data as T;
}

export const api = {
  auth: {
    me: (signal?: AbortSignal) => request<{ user: User | null }>('/auth/me', { signal }),
    login: (email: string, password: string) =>
      request<{ user: User }>('/auth/login', { method: 'POST', json: { email, password } }),
    register: (username: string, email: string, password: string) =>
      request<{ user: User }>('/auth/register', {
        method: 'POST',
        json: { username, email, password },
      }),
    logout: () => request<{ ok: true }>('/auth/logout', { method: 'POST' }),
  },
  folders: {
    list: (signal?: AbortSignal) => request<{ folders: Folder[] }>('/folders', { signal }),
    create: (input: { name: string; description: string; color: string }) =>
      request<Folder>('/folders', { method: 'POST', json: input }),
    remove: (id: string) => request<{ ok: true }>(`/folders/${id}`, { method: 'DELETE' }),
  },
  memes: {
    list: (folderId: string, page: number, signal?: AbortSignal) =>
      request<MemePage>(`/folders/${folderId}/memes?page=${page}`, { signal }),
    search: (q: string, signal?: AbortSignal) =>
      request<{ memes: Meme[] }>(`/memes?q=${encodeURIComponent(q)}`, { signal }),
    upload: (form: FormData) => request<{ meme: Meme }>('/memes', { method: 'POST', form }),
    remove: (id: string) => request<{ ok: true }>(`/memes/${id}`, { method: 'DELETE' }),
  },
};
