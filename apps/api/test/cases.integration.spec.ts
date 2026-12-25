/**
 * Runs against a real Postgres with migrations + supabase/seed.sql applied.
 * TEST_DATABASE_URL must connect as a LOGIN role that inherits app_api (never a superuser,
 * which would bypass RLS). Skipped when the variable is not set.
 */
import { randomUUID } from 'crypto';
import { Pool } from 'pg';
import { RequestContext } from '../src/auth/request-context';
import { CasesService } from '../src/cases/cases.service';
import { DbService } from '../src/db/db.service';

const url = process.env.TEST_DATABASE_URL;
const maybe = url ? describe : describe.skip;

const ORG = '11111111-1111-1111-1111-111111111111';
const OTHER_ORG = '99999999-9999-9999-9999-999999999999';
const WORKER = '22222222-2222-2222-2222-222222222221';
const SUPERVISOR = '22222222-2222-2222-2222-222222222222';
const BENEFICIARY = '33333333-3333-3333-3333-333333333331';

maybe('CasesService (integration)', () => {
  let db: DbService;
  let service: CasesService;
  const worker: RequestContext = { userId: WORKER, orgId: ORG, role: 'field_worker', requestId: 't' };

  beforeAll(() => {
    db = new DbService(new Pool({ connectionString: url }));
    service = new CasesService(db);
  });
  afterAll(() => db.onModuleDestroy());

  it('creates a case once and replays on retry', async () => {
    const key = randomUUID();
    const input = { beneficiaryId: BENEFICIARY, category: 'education.scholarship' };
    const first = await service.create(worker, key, input);
    const retry = await service.create(worker, key, input);
    expect(first.replayed).toBe(false);
    expect(retry.replayed).toBe(true);
    expect(retry.case.id).toBe(first.case.id);
  });

  it('rejects a reused key with a different body', async () => {
    const key = randomUUID();
    await service.create(worker, key, { beneficiaryId: BENEFICIARY, category: 'a' });
    await expect(service.create(worker, key, { beneficiaryId: BENEFICIARY, category: 'b' })).rejects.toThrow(
      /different request/,
    );
  });

  it('cannot reach a beneficiary from another organization', async () => {
    const outsider: RequestContext = { ...worker, orgId: OTHER_ORG };
    await expect(
      service.create(outsider, randomUUID(), { beneficiaryId: BENEFICIARY, category: 'x' }),
    ).rejects.toThrow(/not found/i);
  });

  it('shows a supervisor every case and a worker only their own', async () => {
    const sup: RequestContext = { userId: SUPERVISOR, orgId: ORG, role: 'supervisor', requestId: 't' };
    const all = await service.list(sup);
    const mine = await service.list(worker);
    expect(all.cases.length).toBeGreaterThanOrEqual(mine.cases.length);
    expect(mine.cases.every((c) => c.owner_user_id === WORKER)).toBe(true);
  });
});
