/**
 * Team rules against a real Postgres (migrations + seed applied), with a fake Supabase admin.
 * TEST_DATABASE_URL must connect as a LOGIN role that inherits app_api. Skipped when unset.
 */
import { randomUUID } from 'crypto';
import { Pool } from 'pg';
import { RequestContext } from '../src/auth/request-context';
import { DbService } from '../src/db/db.service';
import { AuthAdmin } from '../src/team/auth-admin';
import { TeamService } from '../src/team/team.service';

const url = process.env.TEST_DATABASE_URL;
const maybe = url ? describe : describe.skip;
const ORG = '11111111-1111-1111-1111-111111111111';

class FakeAuthAdmin implements AuthAdmin {
  accounts = new Map<string, string>(); // email -> id
  passwords = new Map<string, string>(); // id -> password
  async createUser(email: string, password: string) {
    if (this.accounts.has(email)) return null;
    const id = randomUUID();
    this.accounts.set(email, id);
    this.passwords.set(id, password);
    return { id };
  }
  async findUserIdByEmail(email: string) {
    return this.accounts.get(email) ?? null;
  }
  async setPassword(id: string, password: string) {
    this.passwords.set(id, password);
  }
}

maybe('TeamService (integration)', () => {
  let db: DbService;
  let auth: FakeAuthAdmin;
  let team: TeamService;
  let admin: RequestContext;

  beforeAll(async () => {
    db = new DbService(new Pool({ connectionString: url }));
    auth = new FakeAuthAdmin();
    team = new TeamService(db, auth);
    // Make a fresh admin for this run.
    const adminId = (await auth.createUser(`admin-${randomUUID()}@test.org`, 'Password123'))!.id;
    await db.query("select core.add_member($1, $2, 'Test Admin', null, 'org_admin', null)", [ORG, adminId]);
    admin = { userId: adminId, orgId: ORG, role: 'org_admin', requestId: 't' };
  });
  afterAll(() => db.onModuleDestroy());

  it('lets an admin add a field worker with a temporary password', async () => {
    const email = `worker-${randomUUID()}@test.org`;
    const res = await team.add(admin, { email, displayName: 'New Worker', role: 'field_worker', password: 'Temp12345' });
    expect(res.createdAccount).toBe(true);
    const { members } = await team.list(admin);
    expect(members.find((m) => m.email === email)?.role).toBe('field_worker');
  });

  it('adds an existing account without changing its password', async () => {
    const email = `existing-${randomUUID()}@test.org`;
    const id = (await auth.createUser(email, 'TheirOwnPass1'))!.id;
    const res = await team.add(admin, { email, displayName: 'Existing', role: 'supervisor', password: 'Ignored123' });
    expect(res.createdAccount).toBe(false);
    expect(auth.passwords.get(id)).toBe('TheirOwnPass1');
  });

  it('blocks non-admins from managing the team', async () => {
    const worker: RequestContext = { ...admin, role: 'supervisor' };
    await expect(team.list(worker)).rejects.toThrow(/Only NGO admins/);
  });

  it('stops an admin from suspending themselves', async () => {
    await expect(team.update(admin, admin.userId, { status: 'suspended' })).rejects.toThrow(/cannot suspend yourself/);
  });

  it('changes role, suspends and resets password for a member', async () => {
    const email = `change-${randomUUID()}@test.org`;
    const { userId } = await team.add(admin, { email, displayName: 'Change Me', role: 'field_worker', password: 'Temp12345' });
    await team.update(admin, userId, { role: 'supervisor', status: 'suspended', password: 'NewPass123' });
    const member = (await team.list(admin)).members.find((m) => m.user_id === userId);
    expect(member).toMatchObject({ role: 'supervisor', status: 'suspended' });
    expect(auth.passwords.get(userId)).toBe('NewPass123');
  });

  // Needs an admin connection to create a second NGO (the API role cannot create organizations).
  const adminUrl = process.env.TEST_ADMIN_DATABASE_URL;
  (adminUrl ? it : it.skip)('will not reset the password of someone who also works with another NGO', async () => {
    const email = `shared-${randomUUID()}@test.org`;
    const { userId } = await team.add(admin, { email, displayName: 'Shared', role: 'field_worker', password: 'Temp12345' });
    const otherOrg = randomUUID();
    const setup = new Pool({ connectionString: adminUrl });
    try {
      await setup.query("insert into core.organizations (id, name, slug) values ($1, 'Other NGO', $2)", [otherOrg, `other-${otherOrg}`]);
    } finally {
      await setup.end();
    }
    await db.query("select core.add_member($1, $2, 'Shared', null, 'field_worker', null)", [otherOrg, userId]);
    await expect(team.update(admin, userId, { password: 'Hijack123' })).rejects.toThrow(/another NGO/);
  });
});
