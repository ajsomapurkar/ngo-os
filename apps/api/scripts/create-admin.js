/**
 * Creates (or updates) an NGO admin with an email + password, without sending any email.
 * Use it once to create the first admin of an NGO; after that, admins add staff from the Team page.
 *
 * Usage (from apps/api, with SUPABASE_SERVICE_ROLE_KEY in .env):
 *   node scripts/create-admin.js you@example.org "Your Name" "YourPassword123"
 *   node scripts/create-admin.js you@example.org "Your Name" "YourPassword123" <org-id>
 * The org id defaults to the Demo Seva Trust workspace.
 */
const path = require('path');
const { Client } = require('pg');
const { createClient } = require('@supabase/supabase-js');

process.loadEnvFile(path.resolve(__dirname, '..', '.env'));

const DEMO_ORG = '11111111-1111-1111-1111-111111111111';
const [email, name, password, orgId = DEMO_ORG] = process.argv.slice(2);

async function main() {
  if (!email || !name || !password) {
    throw new Error('Usage: node scripts/create-admin.js <email> "<name>" "<password>" [org-id]');
  }
  if (password.length < 8) throw new Error('Use a password of at least 8 characters');
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('Add SUPABASE_SERVICE_ROLE_KEY to apps/api/.env (Supabase -> Project Settings -> API Keys -> secret key)');
  }

  const admin = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  }).auth.admin;

  const target = email.trim().toLowerCase();
  let userId;
  const created = await admin.createUser({ email: target, password, email_confirm: true });
  if (!created.error) {
    userId = created.data.user.id;
    console.log(`Created account for ${target}`);
  } else {
    // Already exists (for example from an earlier email-link attempt): find it and set the password.
    for (let page = 1; page <= 50 && !userId; page++) {
      const { data, error } = await admin.listUsers({ page, perPage: 200 });
      if (error) throw error;
      userId = data.users.find((u) => u.email?.toLowerCase() === target)?.id;
      if (data.users.length < 200) break;
    }
    if (!userId) throw new Error(`Could not create or find ${target}: ${created.error.message}`);
    const upd = await admin.updateUserById(userId, { password, email_confirm: true });
    if (upd.error) throw upd.error;
    console.log(`Account already existed for ${target}; password updated`);
  }

  const db = new Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  try {
    await db.query('select core.add_member($1, $2, $3, $4, $5, null)', [orgId, userId, name, target, 'org_admin']);
    const { rows } = await db.query('select org_name, role from core.my_memberships($1)', [userId]);
    console.log(`Workspaces: ${rows.map((r) => `${r.org_name} (${r.role})`).join(', ')}`);
    console.log('Done. Sign in at http://localhost:3000/login with this email and password.');
  } finally {
    await db.end();
  }
}

main().catch((err) => {
  console.error('Failed:', err.message);
  process.exit(1);
});
