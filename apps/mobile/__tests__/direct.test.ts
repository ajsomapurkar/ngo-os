import { ApiError, createDirectApi, RpcResult } from '../src/lib/api';

const ws = { org_id: '11111111-1111-1111-1111-111111111111', org_name: 'Demo Seva Trust', role: 'field_worker' };
const ok = (data: unknown): RpcResult => ({ data, error: null, status: 200 });

function setup(responses: Array<RpcResult | Error>, org: string | null = ws.org_id) {
  const rpc = jest.fn(async () => {
    const next = responses.shift();
    if (next instanceof Error) throw next;
    return next ?? ok({});
  });
  return { rpc, api: createDirectApi({ rpc, getOrgId: () => org, timeoutMs: 50 }) };
}

describe('direct Supabase mode', () => {
  it('activates and returns valid workspaces only', async () => {
    const { api, rpc } = setup([ok({ acceptedInvites: 1, workspaces: [ws, { org_id: 'x', org_name: 'Bad', role: 'hacker' }] })]);
    await expect(api.activate()).resolves.toEqual({ acceptedInvites: 1, workspaces: [ws] });
    expect(rpc).toHaveBeenCalledWith('mobile_activate', {}, expect.any(AbortSignal));
  });

  it('lists cases for the chosen workspace and status', async () => {
    const row = { id: 'c1', beneficiary_id: 'b', category: 'Health', status: 'open', owner_user_id: 'u', version: 1, created_at: '2026-01-01' };
    const { api, rpc } = setup([ok({ cases: [row] })]);
    await expect(api.cases('open')).resolves.toEqual([row]);
    expect(rpc).toHaveBeenCalledWith('mobile_cases', { p_org: ws.org_id, p_status: 'open' }, expect.any(AbortSignal));
  });

  it('refuses to list cases before a workspace is chosen', async () => {
    const { api, rpc } = setup([], null);
    await expect(api.cases()).rejects.toMatchObject({ status: 400 });
    expect(rpc).not.toHaveBeenCalled();
  });

  it('maps database refusals to the same friendly errors as the API', async () => {
    const { api } = setup([{ data: null, error: { message: 'No access', code: '42501' }, status: 400 }]);
    const e = await api.cases().catch((x) => x);
    expect(e).toBeInstanceOf(ApiError);
    expect(e.friendly).toBe('You do not have access to this workspace.');

    const s = setup([{ data: null, error: { message: 'Not signed in', code: '28000' }, status: 400 }]);
    expect((await s.api.me().catch((x) => x)).friendly).toContain('session has ended');
  });

  it('retries a read once after a dropped connection', async () => {
    const { api, rpc } = setup([{ data: null, error: { message: 'TypeError: Network request failed' }, status: 0 }, ok({ workspaces: [ws] })]);
    await expect(api.me()).resolves.toEqual({ workspaces: [ws] });
    expect(rpc).toHaveBeenCalledTimes(2);
  });

  it('does not retry accepting invites, and reports the network problem', async () => {
    const { api, rpc } = setup([new Error('Network request failed')]);
    const e = await api.activate().catch((x) => x);
    expect(e.friendly).toContain('Could not reach the server');
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it('times out a request that never answers', async () => {
    const rpc = jest.fn((_fn: string, _a: Record<string, unknown>, signal: AbortSignal) => new Promise<RpcResult>((resolve) => {
      signal.addEventListener('abort', () => resolve({ data: null, error: { message: 'AbortError' }, status: 0 }));
    }));
    const api = createDirectApi({ rpc, getOrgId: () => ws.org_id, timeoutMs: 20 });
    const e = await api.me().catch((x) => x);
    expect(e.kind).toBe('timeout');
    expect(rpc).toHaveBeenCalledTimes(2);
  });
});
