import { isRole, Role } from './roles';

export interface Workspace {
  org_id: string;
  org_name: string;
  role: Role;
}

export type CaseStatus = 'open' | 'in_progress' | 'closed';

export interface CaseRow {
  id: string;
  beneficiary_id: string;
  category: string;
  status: CaseStatus;
  owner_user_id: string;
  version: number;
  created_at: string;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly kind: 'http' | 'network' | 'timeout' | 'auth' = 'http',
  ) {
    super(message);
    this.name = 'ApiError';
  }

  /** Message safe to show people: never a stack trace or server internals. */
  get friendly(): string {
    if (this.kind === 'timeout') return 'The server took too long to answer. Check your connection and try again.';
    if (this.kind === 'network') return 'Could not reach the server. Check your connection and try again.';
    if (this.status === 401) return 'Your session has ended. Please sign in again.';
    if (this.status === 403) return 'You do not have access to this workspace.';
    if (this.status >= 500) return 'Something went wrong on the server. Please try again shortly.';
    return this.message;
  }
}

export interface ApiDeps {
  baseUrl: string;
  getToken: () => Promise<string | null>;
  getOrgId: () => string | null;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export function parseWorkspaces(value: unknown): Workspace[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((w) => {
    if (w && typeof w === 'object' && typeof w.org_id === 'string' && typeof w.org_name === 'string' && isRole(w.role)) {
      return [{ org_id: w.org_id, org_name: w.org_name, role: w.role }];
    }
    return [];
  });
}

export function createApi(deps: ApiDeps) {
  const fetchImpl = deps.fetchImpl ?? fetch;
  const timeoutMs = deps.timeoutMs ?? 12_000;

  async function request<T>(path: string, init: RequestInit = {}, opts: { workspace?: boolean; retry?: boolean } = {}): Promise<T> {
    const token = await deps.getToken();
    if (!token) throw new ApiError(401, 'Not signed in', 'auth');

    const headers: Record<string, string> = { Authorization: `Bearer ${token}`, Accept: 'application/json' };
    if (init.body) headers['Content-Type'] = 'application/json';
    if (opts.workspace !== false) {
      const orgId = deps.getOrgId();
      if (!orgId) throw new ApiError(403, 'No workspace selected', 'auth');
      headers['X-Org-Id'] = orgId;
    }

    const attempt = async (): Promise<T> => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      let res: Response;
      try {
        res = await fetchImpl(`${deps.baseUrl}${path}`, { ...init, headers: { ...headers, ...(init.headers as object) }, signal: controller.signal });
      } catch (e) {
        const aborted = (e as Error)?.name === 'AbortError';
        throw new ApiError(0, aborted ? 'Request timed out' : 'Network error', aborted ? 'timeout' : 'network');
      } finally {
        clearTimeout(timer);
      }
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = typeof body?.message === 'string' ? body.message : `Request failed (${res.status})`;
        throw new ApiError(res.status, msg);
      }
      return body as T;
    };

    try {
      return await attempt();
    } catch (e) {
      // Retry idempotent reads once on a dropped connection (common on mobile data).
      const retryable = opts.retry !== false && (init.method ?? 'GET') === 'GET' && e instanceof ApiError && (e.kind === 'network' || e.kind === 'timeout');
      if (retryable) return attempt();
      throw e;
    }
  }

  return {
    async activate() {
      const body = await request<{ workspaces?: unknown; acceptedInvites?: number }>('/v1/me/activate', { method: 'POST' }, { workspace: false });
      return { acceptedInvites: body.acceptedInvites ?? 0, workspaces: parseWorkspaces(body.workspaces) };
    },
    async me() {
      const body = await request<{ workspaces?: unknown }>('/v1/me', {}, { workspace: false });
      return { workspaces: parseWorkspaces(body.workspaces) };
    },
    async cases(status?: CaseStatus) {
      const body = await request<{ cases?: CaseRow[] }>(`/v1/cases${status ? `?status=${status}` : ''}`);
      return Array.isArray(body.cases) ? body.cases : [];
    },
  };
}

export type Api = ReturnType<typeof createApi>;

/** What supabase.rpc() resolves to, reduced to the fields used here (keeps this testable). */
export interface RpcResult {
  data: unknown;
  error: { message: string; code?: string } | null;
  status?: number;
}
export interface DirectDeps {
  rpc: (fn: string, args: Record<string, unknown>, signal: AbortSignal) => PromiseLike<RpcResult>;
  getOrgId: () => string | null;
  timeoutMs?: number;
}

/** Turns a Supabase error into the same ApiError the HTTP client throws, so screens need no changes. */
function rpcError(r: RpcResult): ApiError {
  const code = r.error?.code ?? '';
  const msg = r.error?.message ?? '';
  if (code === '28000' || code === 'PGRST301' || code === 'PGRST303' || r.status === 401) return new ApiError(401, msg, 'auth');
  if (code === '42501' || r.status === 403) return new ApiError(403, msg);
  if (code === '22023') return new ApiError(400, msg);
  // supabase-js reports a failed fetch with no HTTP status.
  if (!r.status || /network request failed|failed to fetch|fetch failed/i.test(msg)) return new ApiError(0, msg, 'network');
  return new ApiError(r.status >= 500 ? r.status : 500, msg);
}

/**
 * Same interface as createApi, backed by the Supabase functions in migration 0005.
 * The database checks identity from the signed-in session and workspace membership itself.
 */
export function createDirectApi(deps: DirectDeps) {
  const timeoutMs = deps.timeoutMs ?? 12_000;

  async function call<T>(fn: string, args: Record<string, unknown> = {}, retry = true): Promise<T> {
    const attempt = async (): Promise<T> => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const r = await deps.rpc(fn, args, controller.signal);
        if (controller.signal.aborted) throw new ApiError(0, 'Timed out', 'timeout');
        if (r.error) throw rpcError(r);
        return (r.data ?? {}) as T;
      } catch (e) {
        if (e instanceof ApiError) throw e;
        if (controller.signal.aborted) throw new ApiError(0, 'Timed out', 'timeout');
        throw new ApiError(0, e instanceof Error ? e.message : 'Network error', 'network');
      } finally {
        clearTimeout(timer);
      }
    };
    try {
      return await attempt();
    } catch (e) {
      if (retry && e instanceof ApiError && (e.kind === 'network' || e.kind === 'timeout')) return attempt();
      throw e;
    }
  }

  return {
    async activate() {
      // Accepting invites is a write: never retried automatically (it is idempotent, but stay conservative).
      const body = await call<{ workspaces?: unknown; acceptedInvites?: number }>('mobile_activate', {}, false);
      return { acceptedInvites: body.acceptedInvites ?? 0, workspaces: parseWorkspaces(body.workspaces) };
    },
    async me() {
      const body = await call<{ workspaces?: unknown }>('mobile_me');
      return { workspaces: parseWorkspaces(body.workspaces) };
    },
    async cases(status?: CaseStatus) {
      const org = deps.getOrgId();
      if (!org) throw new ApiError(400, 'Choose a workspace first.');
      const body = await call<{ cases?: CaseRow[] }>('mobile_cases', { p_org: org, p_status: status ?? null });
      return Array.isArray(body.cases) ? body.cases : [];
    },
  } satisfies Api;
}
