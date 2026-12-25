/**
 * Local smoke test: signs a short-lived token for the SYNTHETIC demo field worker,
 * then lists their cases and creates one, through the running API (default port 4000).
 * Reads apps/api/.env; the secret never leaves your machine.
 *
 * Usage (with the API running in another window):
 *   cd apps/api
 *   node scripts/smoke.js
 */
const path = require('path');
const { randomUUID } = require('crypto');
const { SignJWT } = require('jose');

process.loadEnvFile(path.resolve(__dirname, '..', '.env'));

const API = `http://127.0.0.1:${process.env.PORT || 4000}`;
const DEMO_ORG = '11111111-1111-1111-1111-111111111111';
const DEMO_WORKER = '22222222-2222-2222-2222-222222222221';
const DEMO_BENEFICIARY = '33333333-3333-3333-3333-333333333332';

async function main() {
  if (!process.env.SUPABASE_JWT_SECRET) {
    throw new Error('SUPABASE_JWT_SECRET is needed in apps/api/.env for this local test');
  }
  const token = await new SignJWT({ role: 'authenticated' })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(DEMO_WORKER)
    .setIssuer(`${process.env.SUPABASE_URL.replace(/\/+$/, '')}/auth/v1`)
    .setAudience('authenticated')
    .setExpirationTime('5m')
    .sign(new TextEncoder().encode(process.env.SUPABASE_JWT_SECRET));

  const headers = { Authorization: `Bearer ${token}`, 'X-Org-Id': DEMO_ORG };

  const me = await fetch(`${API}/v1/me`, { headers: { Authorization: headers.Authorization } });
  const meBody = await me.json();
  console.log(`GET /v1/me -> ${me.status}`);
  if (me.ok) console.log(`  workspaces: ${meBody.workspaces.map((w) => `${w.org_name} (${w.role})`).join(', ')}`);

  const list = await fetch(`${API}/v1/cases`, { headers });
  const listBody = await list.json();
  console.log(`GET /v1/cases -> ${list.status}`);
  if (!list.ok) return console.log(listBody);
  console.log(`  ${listBody.cases.length} case(s) visible to the demo field worker`);

  const key = randomUUID();
  const body = JSON.stringify({ beneficiaryId: DEMO_BENEFICIARY, category: 'health.followup' });
  const post = (k) =>
    fetch(`${API}/v1/cases`, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json', 'Idempotency-Key': k },
      body,
    }).then(async (r) => ({ status: r.status, body: await r.json() }));

  const first = await post(key);
  const retry = await post(key);
  console.log(`POST /v1/cases -> ${first.status} (replayed: ${first.body.replayed})`);
  console.log(`POST retry     -> ${retry.status} (replayed: ${retry.body.replayed}, same case: ${first.body.case?.id === retry.body.case?.id})`);

  const wrongOrg = await fetch(`${API}/v1/cases`, {
    headers: { ...headers, 'X-Org-Id': '99999999-9999-9999-9999-999999999999' },
  });
  console.log(`Wrong workspace -> ${wrongOrg.status} (expected 403)`);
}

main().catch((err) => {
  if (err.message === 'fetch failed') {
    console.error(`Smoke test failed: could not reach the API at ${API}.`);
    console.error('Start it in another window first: pnpm --filter @ngo-os/api dev');
    console.error(`Then check ${API}/health in your browser.`);
  } else {
    console.error('Smoke test failed:', err.message);
  }
  process.exit(1);
});
