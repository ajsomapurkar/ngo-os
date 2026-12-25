'use client';

import { supabase } from './supabase';

export type Role = 'field_worker' | 'supervisor' | 'program_manager' | 'org_admin';

export interface Workspace {
  org_id: string;
  org_name: string;
  role: Role;
}

export interface CaseRow {
  id: string;
  beneficiary_id: string;
  category: string;
  status: 'open' | 'in_progress' | 'closed';
  owner_user_id: string;
  version: number;
  created_at: string;
}

export interface Member {
  user_id: string;
  display_name: string;
  email: string | null;
  phone: string | null;
  role: Role;
  status: 'active' | 'suspended';
  created_at: string;
}

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
const WORKSPACE_KEY = 'ngo-os.workspace';
const WORKSPACE_EVENT = 'ngo-os:workspace';

/** The chosen workspace is a per-browser convenience only; the API re-checks membership on every call. */
export function getWorkspace(): Workspace | null {
  try {
    const raw = localStorage.getItem(WORKSPACE_KEY);
    return raw ? (JSON.parse(raw) as Workspace) : null;
  } catch {
    return null;
  }
}

export function setWorkspace(ws: Workspace | null) {
  try {
    if (ws) localStorage.setItem(WORKSPACE_KEY, JSON.stringify(ws));
    else localStorage.removeItem(WORKSPACE_KEY);
  } catch {
    /* storage unavailable: the user just picks again next time */
  }
  window.dispatchEvent(new Event(WORKSPACE_EVENT));
}

export function onWorkspaceChange(fn: () => void) {
  window.addEventListener(WORKSPACE_EVENT, fn);
  return () => window.removeEventListener(WORKSPACE_EVENT, fn);
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

function messageFrom(body: any, status: number): string {
  const m = body?.message;
  if (typeof m === 'string') return m;
  if (m && typeof m === 'object') {
    const first = Object.entries(m.fieldErrors ?? m).find(([, v]) => Array.isArray(v) && v.length);
    if (first) return `${first[0]}: ${(first[1] as string[])[0]}`;
  }
  return `Request failed (${status})`;
}

async function call<T>(path: string, init: RequestInit = {}, withWorkspace = true): Promise<T> {
  const { data } = await supabase().auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new ApiError(401, 'Not signed in');

  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (init.body) headers.set('Content-Type', 'application/json');
  if (withWorkspace) {
    const ws = getWorkspace();
    if (!ws) throw new ApiError(403, 'No workspace selected');
    headers.set('X-Org-Id', ws.org_id);
  }
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, { ...init, headers });
  } catch {
    throw new ApiError(0, 'Cannot reach the API. Is it running on port 4000?');
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, messageFrom(body, res.status));
  return body as T;
}

export const api = {
  activate: () =>
    call<{ acceptedInvites: number; workspaces: Workspace[] }>('/v1/me/activate', { method: 'POST' }, false),
  me: () => call<{ userId: string; workspaces: Workspace[] }>('/v1/me', {}, false),
  cases: (status?: string) => call<{ cases: CaseRow[] }>(`/v1/cases${status ? `?status=${status}` : ''}`),
  team: () => call<{ members: Member[] }>('/v1/team'),
  addMember: (input: { email: string; displayName: string; role: Role; password: string }) =>
    call<{ userId: string; createdAccount: boolean; note: string }>('/v1/team', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  updateMember: (userId: string, input: { role?: Role; status?: 'active' | 'suspended'; password?: string }) =>
    call<{ ok: true }>(`/v1/team/${userId}`, { method: 'PATCH', body: JSON.stringify(input) }),
};

/** Readable temporary password: 10 characters, no look-alikes (0/O, 1/l/I). */
export function tempPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  const bytes = new Uint32Array(10);
  crypto.getRandomValues(bytes);
  const pwd = Array.from(bytes, (b) => chars[b % chars.length]).join('');
  return /\d/.test(pwd) ? pwd : pwd.slice(0, 9) + '7';
}
