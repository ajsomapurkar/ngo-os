import { createRemoteJWKSet, decodeProtectedHeader, JWTPayload, jwtVerify } from 'jose';

export interface VerifiedIdentity {
  userId: string;
  phone: string | null;
  email: string | null;
}

export interface TokenVerifierOptions {
  supabaseUrl: string;
  /** Legacy shared secret (HS256). Optional once the project uses asymmetric signing keys. */
  jwtSecret?: string;
  /** Override for tests; defaults to the project's public JWKS endpoint. */
  jwksUrl?: string;
}

/**
 * Verifies Supabase Auth access tokens.
 * - New projects sign with asymmetric keys (ES256/RS256): verified against the public JWKS.
 * - Older projects sign with the shared JWT secret (HS256).
 * Issuer, audience and expiry are always checked.
 */
export class TokenVerifier {
  private readonly issuer: string;
  private readonly secret?: Uint8Array;
  private readonly jwks: ReturnType<typeof createRemoteJWKSet>;

  constructor(opts: TokenVerifierOptions) {
    const base = opts.supabaseUrl.replace(/\/+$/, '');
    this.issuer = `${base}/auth/v1`;
    this.secret = opts.jwtSecret ? new TextEncoder().encode(opts.jwtSecret) : undefined;
    this.jwks = createRemoteJWKSet(new URL(opts.jwksUrl ?? `${this.issuer}/.well-known/jwks.json`), {
      cacheMaxAge: 10 * 60 * 1000,
    });
  }

  async verify(token: string): Promise<VerifiedIdentity> {
    const { alg } = decodeProtectedHeader(token);
    const options = { issuer: this.issuer, audience: 'authenticated' };
    let payload: JWTPayload;
    if (alg === 'HS256') {
      if (!this.secret) throw new Error('HS256 tokens are not accepted without a JWT secret');
      ({ payload } = await jwtVerify(token, this.secret, { ...options, algorithms: ['HS256'] }));
    } else {
      ({ payload } = await jwtVerify(token, this.jwks, { ...options, algorithms: ['ES256', 'RS256'] }));
    }
    if (typeof payload.sub !== 'string') throw new Error('Token has no subject');
    return {
      userId: payload.sub,
      phone: typeof payload.phone === 'string' && payload.phone ? payload.phone : null,
      email: typeof payload.email === 'string' && payload.email ? payload.email : null,
    };
  }
}
