import type { LoginCredentials, MeseReportPayload, Subscribes } from '../types';

interface ApiOk {
  ok: true;
}

interface ApiErrorPayload {
  ok: false;
  error: string;
  message?: string;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message = code,
  ) {
    super(message);
  }
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
    ...init,
  });
  const payload = await response.json().catch(() => null) as ApiErrorPayload | (ApiOk & T) | null;
  if (!response.ok || payload?.ok === false) {
    const err = payload && 'error' in payload ? payload : null;
    throw new ApiError(response.status, err?.error ?? 'request_failed', err?.message);
  }
  return payload as T;
}

function post<T>(path: string, body?: unknown): Promise<T> {
  return apiFetch<T>(path, {
    method: 'POST',
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export interface SessionPayload {
  user: string | null;
  isAdmin: boolean;
}

export interface MessagePayload {
  id: number;
  body: string;
  createdAt: string;
}

export interface AdminListPayload {
  users: string[];
  games: string[];
}

export const api = {
  session: () => apiFetch<ApiOk & SessionPayload>('/api/session'),
  login: (credentials: LoginCredentials) =>
    post<ApiOk & { user: string; isAdmin: boolean; isNew: boolean }>('/api/auth/login', credentials),
  logout: () => post<ApiOk>('/api/auth/logout'),
  changePassword: (body: { password: string; newPassword: string }) =>
    post<ApiOk>('/api/auth/password', body),

  games: () => apiFetch<ApiOk & { subscribes: Subscribes }>('/api/games'),
  subscribe: (body: { game: string; enabled: boolean }) =>
    post<ApiOk & { subscribes: Subscribes }>('/api/subscriptions', body),

  messages: (after = 0) => apiFetch<ApiOk & { messages: MessagePayload[] }>(`/api/messages?after=${after}`),
  sendMessage: (message: string) => post<ApiOk & { message: MessagePayload }>('/api/messages', { message }),

  meseReport: (game: string) =>
    apiFetch<ApiOk & { report: MeseReportPayload }>(`/api/mese/${encodeURIComponent(game)}/report`),
  meseSubmit: (game: string, body: {
    period: number;
    price: number;
    prod: number;
    mk: number;
    ci: number;
    rd: number;
  }) => post<ApiOk & { report: MeseReportPayload }>(`/api/mese/${encodeURIComponent(game)}/submit`, body),

  rtmeseReport: (game: string) =>
    apiFetch<ApiOk & { report: MeseReportPayload }>(`/api/rtmese/${encodeURIComponent(game)}/report`),
  rtmeseSubmit: (game: string, body: {
    price: number;
    prod_rate: number;
    mk: number;
    ci: number;
    rd: number;
  }) => post<ApiOk>(`/api/rtmese/${encodeURIComponent(game)}/submit`, body),

  adminList: () => apiFetch<ApiOk & AdminListPayload>('/api/admin/list'),
  adminMeseInit: (body: { game: string; players: string[]; preset: string; settings: unknown[] }) =>
    post<ApiOk>('/api/admin/mese/init', body),
  adminMeseAlloc: (body: { game: string; settings: unknown[] }) =>
    post<ApiOk>('/api/admin/mese/alloc', body),
  adminMeseReport: (game: string) =>
    apiFetch<ApiOk & { report: MeseReportPayload }>(`/api/admin/mese/${encodeURIComponent(game)}/report`),
  adminRtmeseInit: (body: { game: string; players: string[]; ticks: number; events: unknown[] }) =>
    post<ApiOk>('/api/admin/rtmese/init', body),
  adminRtmeseSchedule: (body: { game: string; delay: number }) =>
    post<ApiOk>('/api/admin/rtmese/schedule', body),
  adminRtmeseStop: (game: string) => post<ApiOk>('/api/admin/rtmese/stop', { game }),
  adminRtmeseReport: (game: string) =>
    apiFetch<ApiOk & { report: MeseReportPayload }>(`/api/admin/rtmese/${encodeURIComponent(game)}/report`),
};
