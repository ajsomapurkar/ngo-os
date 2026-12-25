import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Pool, PoolClient } from 'pg';

/**
 * All tenant-owned queries go through withTenant(). It opens a transaction and sets
 * app.org_id with is_local=true, so the setting dies with the transaction and can
 * never leak to the next request that reuses the pooled connection.
 */
@Injectable()
export class DbService implements OnModuleDestroy {
  constructor(private readonly pool: Pool) {}

  async withTenant<T>(orgId: string, fn: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('begin');
      await client.query("select set_config('app.org_id', $1, true)", [orgId]);
      const result = await fn(client);
      await client.query('commit');
      return result;
    } catch (err) {
      await client.query('rollback');
      throw err;
    } finally {
      client.release();
    }
  }

  /** Non-tenant lookups (membership resolution). Keep these few and read-only. */
  query<T extends object = Record<string, unknown>>(sql: string, params: unknown[] = []) {
    return this.pool.query<T>(sql, params);
  }

  async onModuleDestroy() {
    await this.pool.end();
  }
}
