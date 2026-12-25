import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { z } from 'zod';
import { canViewAllCases, RequestContext } from '../auth/request-context';
import { requestHash } from '../common/idempotency';
import { DbService } from '../db/db.service';

export const CreateCaseSchema = z.object({
  beneficiaryId: z.string().uuid(),
  category: z.string().min(1).max(100),
});
export type CreateCaseInput = z.infer<typeof CreateCaseSchema>;

export interface CaseRow {
  id: string;
  beneficiary_id: string;
  category: string;
  status: string;
  owner_user_id: string;
  version: number;
  created_at: string;
}

@Injectable()
export class CasesService {
  constructor(private readonly db: DbService) {}

  /**
   * Creates a case exactly once per Idempotency-Key. The case, its audit event and its
   * outbox event commit in one transaction, so a crash can never leave one without the others.
   */
  async create(ctx: RequestContext, idemKey: string, input: CreateCaseInput) {
    const hash = requestHash(input);
    return this.db.withTenant(ctx.orgId, async (c) => {
      // Serialize concurrent retries of the same key.
      await c.query('select pg_advisory_xact_lock(hashtext($1))', [`${ctx.orgId}:${idemKey}`]);

      const prior = await c.query<{ request_hash: string; response: { case: CaseRow } }>(
        'select request_hash, response from core.idempotency_records where org_id = $1 and key = $2',
        [ctx.orgId, idemKey],
      );
      if (prior.rows[0]) {
        if (prior.rows[0].request_hash !== hash) {
          throw new ConflictException('Idempotency-Key reused with a different request');
        }
        return { ...prior.rows[0].response, replayed: true };
      }

      // RLS limits this lookup to the caller's organization.
      const ben = await c.query('select 1 from core.beneficiaries where id = $1', [input.beneficiaryId]);
      if (!ben.rowCount) throw new NotFoundException('Beneficiary not found');

      const { rows } = await c.query<CaseRow>(
        `insert into core.cases (org_id, beneficiary_id, category, owner_user_id)
         values ($1, $2, $3, $4)
         returning id, beneficiary_id, category, status, owner_user_id, version, created_at`,
        [ctx.orgId, input.beneficiaryId, input.category, ctx.userId],
      );
      const created = rows[0];

      await c.query(
        `insert into core.audit_events (org_id, actor_user_id, action, target_type, target_id, request_id)
         values ($1, $2, 'case.create', 'case', $3, $4)`,
        [ctx.orgId, ctx.userId, created.id, ctx.requestId],
      );
      await c.query(
        `insert into core.outbox_events (org_id, event_type, aggregate_id, payload)
         values ($1, 'case.created', $2, $3)`,
        [ctx.orgId, created.id, { caseId: created.id }],
      );

      const response = { case: created };
      await c.query(
        'insert into core.idempotency_records (org_id, key, request_hash, response) values ($1, $2, $3, $4)',
        [ctx.orgId, idemKey, hash, response],
      );
      return { ...response, replayed: false };
    });
  }

  /** Field workers see their own cases; supervisors and above see the whole organization. */
  async list(ctx: RequestContext, status?: string) {
    return this.db.withTenant(ctx.orgId, async (c) => {
      const params: unknown[] = [];
      const where: string[] = [];
      if (!canViewAllCases(ctx.role)) {
        params.push(ctx.userId);
        where.push(`owner_user_id = $${params.length}`);
      }
      if (status) {
        params.push(status);
        where.push(`status = $${params.length}`);
      }
      const { rows } = await c.query<CaseRow>(
        `select id, beneficiary_id, category, status, owner_user_id, version, created_at
         from core.cases ${where.length ? 'where ' + where.join(' and ') : ''}
         order by created_at desc limit 100`,
        params,
      );
      return { cases: rows };
    });
  }
}
