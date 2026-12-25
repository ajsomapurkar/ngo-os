import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DbService } from '../db/db.service';
import { Role } from './request-context';
import { TokenVerifier, VerifiedIdentity } from './token-verifier';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function identify(verifier: TokenVerifier, req: any): Promise<VerifiedIdentity> {
  const header: string | undefined = req.headers['authorization'];
  if (!header?.startsWith('Bearer ')) throw new UnauthorizedException();
  try {
    return await verifier.verify(header.slice(7));
  } catch {
    throw new UnauthorizedException();
  }
}

/** Signed-in user, no workspace needed (e.g. GET /v1/me, POST /v1/me/activate). */
@Injectable()
export class IdentityGuard implements CanActivate {
  constructor(private readonly verifier: TokenVerifier) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    req.identity = await identify(this.verifier, req);
    return true;
  }
}

/**
 * Signed-in user acting inside a workspace. Reads X-Org-Id and checks a real, active
 * membership server-side; the client's org id is never trusted on its own.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly verifier: TokenVerifier,
    private readonly db: DbService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const identity = await identify(this.verifier, req);

    const orgId: string | undefined = req.headers['x-org-id'];
    if (!orgId || !UUID.test(orgId)) throw new ForbiddenException('Select a workspace');

    const { rows } = await this.db.query<{ role: Role | null }>(
      'select core.membership_role($1, $2) as role',
      [identity.userId, orgId],
    );
    const role = rows[0]?.role;
    if (!role) throw new ForbiddenException();

    req.identity = identity;
    req.ctx = { userId: identity.userId, orgId, role, requestId: req.headers['x-request-id'] ?? randomUUID() };
    return true;
  }
}
