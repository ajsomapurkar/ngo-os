import { createClient, SupabaseClient } from '@supabase/supabase-js';

/** The few Supabase Auth admin actions the API needs. An interface so tests can fake it. */
export interface AuthAdmin {
  /** Creates a confirmed email+password account. Returns null if the email already has an account. */
  createUser(email: string, password: string): Promise<{ id: string } | null>;
  findUserIdByEmail(email: string): Promise<string | null>;
  setPassword(userId: string, password: string): Promise<void>;
}

export const AUTH_ADMIN = Symbol('AUTH_ADMIN');

/**
 * Uses the project's SECRET (service-role) key. Server-side only: this key can manage every
 * account, so it lives in apps/api/.env and never in the web app.
 */
export class SupabaseAuthAdmin implements AuthAdmin {
  private readonly client: SupabaseClient;

  constructor(supabaseUrl: string, secretKey: string) {
    this.client = createClient(supabaseUrl, secretKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  async createUser(email: string, password: string) {
    const { data, error } = await this.client.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) {
      if (error.status === 422 || /already/i.test(error.message)) return null;
      throw new Error(`Could not create account: ${error.message}`);
    }
    return { id: data.user.id };
  }

  async findUserIdByEmail(email: string) {
    const target = email.toLowerCase();
    for (let page = 1; page <= 50; page++) {
      const { data, error } = await this.client.auth.admin.listUsers({ page, perPage: 200 });
      if (error) throw new Error(`Could not look up account: ${error.message}`);
      const hit = data.users.find((u) => u.email?.toLowerCase() === target);
      if (hit) return hit.id;
      if (data.users.length < 200) return null;
    }
    return null;
  }

  async setPassword(userId: string, password: string) {
    const { error } = await this.client.auth.admin.updateUserById(userId, { password });
    if (error) throw new Error(`Could not set password: ${error.message}`);
  }
}
