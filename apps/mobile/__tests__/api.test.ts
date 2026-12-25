import { ApiError, createApi } from '../src/lib/api';

const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body }) as Response;
const fail = (status: number, body: unknown = {}) => ({ ok: false, status, json: async () => body }) as Response;

function setup(fetchImpl: jest.Mock, org: string | null = 'org-1', token: string | null = 'tok') {
  return createApi({ baseUrl: 'http://api.test', getToken: async () => token, getOrgId: () => org, fetchImpl: fetchImpl as unknown as typeof fetch, timeoutMs: 50 });
}

describe('API client', () => {
  it('sends the token and workspace header, and returns cases', async () => {
    const f = jest.fn(async () => ok({ cases: [{ id: '1' }] }));
    const cases = await setup(f).cases('open');
    expect(cases).toEqual([{ id: '1' }]);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('http://api.test/v1/cases?status=open');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer tok');
    expect((init.headers as Record<string, string>)['X-Org-Id']).toBe('org-1');
  });

  it('does not send a workspace header to /v1/me/activate', async () => {
    const f = jest.fn(async () => ok({ workspaces: [] }));
    await setup(f, null).activate();
    const [, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.headers as Record<string, string>)['X-Org-Id']).toBeUndefined();
    expect(init.method).toBe('POST');
  });

  it('drops workspaces with unknown roles', async () => {
    const f = jest.fn(async () => ok({ workspaces: [{ org_id: 'a', org_name: 'A', role: 'supervisor' }, { org_id: 'b', org_name: 'B', role: 'root' }, null] }));
    const { workspaces } = await setup(f).activate();
    expect(workspaces).toEqual([{ org_id: 'a', org_name: 'A', role: 'supervisor' }]);
  });

  it('refuses to call without a token or workspace', async () => {
    await expect(setup(jest.fn(), 'org', null).cases()).rejects.toMatchObject({ status: 401, kind: 'auth' });
    await expect(setup(jest.fn(), null).cases()).rejects.toMatchObject({ status: 403 });
  });

  it('turns HTTP errors into friendly messages', async () => {
    const f = jest.fn(async () => fail(403, { message: 'Forbidden' }));
    const err = await setup(f).cases().catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.friendly).toBe('You do not have access to this workspace.');
    const err500 = await setup(jest.fn(async () => fail(500))).cases().catch((e) => e);
    expect(err500.friendly).toMatch(/server/i);
  });

  it('retries a read once after a dropped connection', async () => {
    const f = jest.fn().mockRejectedValueOnce(new TypeError('Network request failed')).mockResolvedValueOnce(ok({ cases: [] }));
    await expect(setup(f).cases()).resolves.toEqual([]);
    expect(f).toHaveBeenCalledTimes(2);
  });

  it('never retries writes', async () => {
    const f = jest.fn().mockRejectedValue(new TypeError('Network request failed'));
    await expect(setup(f).activate()).rejects.toMatchObject({ kind: 'network' });
    expect(f).toHaveBeenCalledTimes(1);
  });

  it('times out slow requests', async () => {
    const f = jest.fn((_url: string, init: RequestInit) => new Promise((_, reject) => {
      init.signal?.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })));
    }));
    const err = await setup(f as unknown as jest.Mock).cases().catch((e) => e);
    expect(err.kind).toBe('timeout');
    expect(err.friendly).toMatch(/too long/);
  });
});
