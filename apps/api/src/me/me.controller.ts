import { Controller, Get, HttpCode, Post, Req, UseGuards } from '@nestjs/common';
import { IdentityGuard } from '../auth/auth.guard';
import { VerifiedIdentity } from '../auth/token-verifier';
import { DbService } from '../db/db.service';

interface Workspace {
  org_id: string;
  org_name: string;
  role: string;
}

@Controller('v1/me')
@UseGuards(IdentityGuard)
export class MeController {
  constructor(private readonly db: DbService) {}

  /** Workspaces the signed-in user can open. */
  @Get()
  async me(@Req() req: { identity: VerifiedIdentity }) {
    return { userId: req.identity.userId, workspaces: await this.workspaces(req.identity.userId) };
  }

  /**
   * Call after each sign-in. Accepts any pending invites that match the VERIFIED phone or
   * email in the token (never values from the request body), then returns workspaces.
   */
  @Post('activate')
  @HttpCode(200)
  async activate(@Req() req: { identity: VerifiedIdentity }) {
    const { userId, phone, email } = req.identity;
    const { rows } = await this.db.query<{ accepted: number }>(
      'select core.activate_user($1, $2, $3) as accepted',
      [userId, phone, email],
    );
    return { userId, acceptedInvites: rows[0]?.accepted ?? 0, workspaces: await this.workspaces(userId) };
  }

  private async workspaces(userId: string): Promise<Workspace[]> {
    const { rows } = await this.db.query<Workspace>(
      'select org_id, org_name, role from core.my_memberships($1)',
      [userId],
    );
    return rows;
  }
}
