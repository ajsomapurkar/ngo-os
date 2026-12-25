import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import { z } from 'zod';
import { RequestContext } from '../auth/request-context';
import { DbService } from '../db/db.service';
import { AUTH_ADMIN, AuthAdmin } from './auth-admin';

export const ROLES = ['field_worker', 'supervisor', 'program_manager', 'org_admin'] as const;

export const AddMemberSchema = z.object({
  email: z.string().email().max(200),
  displayName: z.string().trim().min(1).max(100),
  role: z.enum(ROLES),
  password: z.string().min(8).max(72),
});

export const UpdateMemberSchema = z
  .object({
    role: z.enum(ROLES).optional(),
    status: z.enum(['active', 'suspended']).optional(),
    password: z.string().min(8).max(72).optional(),
  })
  .refine((v) => v.role || v.status || v.password, 'Nothing to change');

export interface MemberRow {
  user_id: string;
  display_name: string;
  email: string | null;
  phone: string | null;
  role: string;
  status: string;
  created_at: string;
}

@Injectable()
export class TeamService {
  constructor(
    private readonly db: DbService,
    @Optional() @Inject(AUTH_ADMIN) private readonly authAdmin?: AuthAdmin,
  ) {}

  private assertAdmin(ctx: RequestContext) {
    if (ctx.role !== 'org_admin') throw new ForbiddenException('Only NGO admins can manage the team');
  }

  private requireAuthAdmin(): AuthAdmin {
    if (!this.authAdmin) {
      throw new ServiceUnavailableException('Add SUPABASE_SERVICE_ROLE_KEY to apps/api/.env to manage accounts');
    }
    return this.authAdmin;
  }

  async list(ctx: RequestContext) {
    this.assertAdmin(ctx);
    return this.db.withTenant(ctx.orgId, async (c) => {
      const { rows } = await c.query<MemberRow>(
        `select m.user_id, u.display_name, u.email, u.phone, m.role, m.status, m.created_at
         from core.memberships m join core.users u on u.id = m.user_id
         where m.status <> 'removed'
         order by m.status, u.display_name`,
      );
      return { members: rows };
    });
  }

  /**
   * Creates a confirmed account with a temporary password (no email is sent) and adds it to
   * this NGO. If the email already has an account, adds that person without touching their password.
   */
  async add(ctx: RequestContext, input: z.infer<typeof AddMemberSchema>) {
    this.assertAdmin(ctx);
    const admin = this.requireAuthAdmin();
    const email = input.email.trim().toLowerCase();

    let created = true;
    let userId = (await admin.createUser(email, input.password))?.id ?? null;
    if (!userId) {
      created = false;
      userId = await admin.findUserIdByEmail(email);
      if (!userId) throw new ConflictException('That email has an account that could not be found');
    }

    await this.db.query('select core.add_member($1, $2, $3, $4, $5, $6)', [
      ctx.orgId, userId, input.displayName, email, input.role, ctx.userId,
    ]);
    return {
      userId,
      createdAccount: created,
      note: created
        ? 'Account created. Share the temporary password with them privately.'
        : 'This email already had an account, so they were added with their existing password.',
    };
  }

  async update(ctx: RequestContext, userId: string, input: z.infer<typeof UpdateMemberSchema>) {
    this.assertAdmin(ctx);
    if (userId === ctx.userId && (input.status === 'suspended' || (input.role && input.role !== 'org_admin'))) {
      throw new BadRequestException('You cannot suspend yourself or remove your own admin role');
    }

    await this.db.withTenant(ctx.orgId, async (c) => {
      const target = await c.query<{ role: string; status: string }>(
        'select role, status from core.memberships where user_id = $1',
        [userId],
      );
      if (!target.rowCount) throw new NotFoundException('Not a member of this NGO');

      const losingAdmin =
        target.rows[0].role === 'org_admin' &&
        ((input.role && input.role !== 'org_admin') || input.status === 'suspended');
      if (losingAdmin) {
        const admins = await c.query<{ n: number }>(
          "select count(*)::int as n from core.memberships where role = 'org_admin' and status = 'active'",
        );
        if (admins.rows[0].n <= 1) throw new BadRequestException('An NGO must keep at least one active admin');
      }

      if (input.role || input.status) {
        await c.query(
          `update core.memberships set role = coalesce($2, role), status = coalesce($3, status) where user_id = $1`,
          [userId, input.role ?? null, input.status ?? null],
        );
        await c.query(
          `insert into core.audit_events (org_id, actor_user_id, action, target_type, target_id, request_id)
           values ($1, $2, 'member.update', 'user', $3, $4)`,
          [ctx.orgId, ctx.userId, userId, ctx.requestId],
        );
      }
    });

    if (input.password) {
      // A password belongs to the person, not the NGO: only reset it when this NGO is their only one.
      const { rows } = await this.db.query<{ org_id: string }>('select org_id from core.my_memberships($1)', [userId]);
      if (rows.some((r) => r.org_id !== ctx.orgId)) {
        throw new ForbiddenException('This person also works with another NGO, so they must change their own password');
      }
      await this.requireAuthAdmin().setPassword(userId, input.password);
      await this.db.withTenant(ctx.orgId, (c) =>
        c.query(
          `insert into core.audit_events (org_id, actor_user_id, action, target_type, target_id, request_id)
           values ($1, $2, 'member.password_reset', 'user', $3, $4)`,
          [ctx.orgId, ctx.userId, userId, ctx.requestId],
        ),
      );
    }
    return { ok: true };
  }
}
