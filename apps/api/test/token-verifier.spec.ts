import { createServer, Server } from 'http';
import { AddressInfo } from 'net';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { TokenVerifier } from '../src/auth/token-verifier';

const SUPABASE_URL = 'https://demo-project.supabase.co';
const ISSUER = `${SUPABASE_URL}/auth/v1`;
const SECRET = 'test-secret-0123456789abcdef-test';

describe('TokenVerifier', () => {
  let server: Server;
  let jwksUrl: string;
  let privateKey: CryptoKey;

  beforeAll(async () => {
    const pair = await generateKeyPair('ES256');
    privateKey = pair.privateKey as CryptoKey;
    const jwk = { ...(await exportJWK(pair.publicKey)), kid: 'test-key', alg: 'ES256', use: 'sig' };
    server = createServer((_, res) => {
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify({ keys: [jwk] }));
    });
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()));
    jwksUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/jwks.json`;
  });
  afterAll(() => new Promise<void>((r) => server.close(() => r())));

  const verifier = () => new TokenVerifier({ supabaseUrl: SUPABASE_URL, jwtSecret: SECRET, jwksUrl });

  const hs256 = (claims: Record<string, unknown> = {}, issuer = ISSUER, exp = '5m') =>
    new SignJWT({ email: 'worker@example.org', ...claims })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject('user-1')
      .setIssuer(issuer)
      .setAudience('authenticated')
      .setExpirationTime(exp)
      .sign(new TextEncoder().encode(SECRET));

  it('accepts a valid HS256 token and returns its claims', async () => {
    const id = await verifier().verify(await hs256({ phone: '919876543210' }));
    expect(id).toEqual({ userId: 'user-1', phone: '919876543210', email: 'worker@example.org' });
  });

  it('accepts a valid ES256 token signed with the project key (new Supabase projects)', async () => {
    const token = await new SignJWT({ phone: '919876543210' })
      .setProtectedHeader({ alg: 'ES256', kid: 'test-key' })
      .setSubject('user-2')
      .setIssuer(ISSUER)
      .setAudience('authenticated')
      .setExpirationTime('5m')
      .sign(privateKey);
    const id = await verifier().verify(token);
    expect(id.userId).toBe('user-2');
    expect(id.phone).toBe('919876543210');
  });

  it('rejects a token from another project', async () => {
    await expect(verifier().verify(await hs256({}, 'https://other.supabase.co/auth/v1'))).rejects.toThrow();
  });

  it('rejects an expired token', async () => {
    await expect(verifier().verify(await hs256({}, ISSUER, '-1m'))).rejects.toThrow();
  });

  it('rejects HS256 tokens when no secret is configured', async () => {
    const noSecret = new TokenVerifier({ supabaseUrl: SUPABASE_URL, jwksUrl });
    await expect(noSecret.verify(await hs256())).rejects.toThrow(/not accepted/);
  });
});
