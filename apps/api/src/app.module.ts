import { Module } from '@nestjs/common';
import { AuthGuard, IdentityGuard } from './auth/auth.guard';
import { TokenVerifier } from './auth/token-verifier';
import { CasesController } from './cases/cases.controller';
import { CasesService } from './cases/cases.service';
import { loadConfig } from './config';
import { DbModule } from './db/db.module';
import { HealthController } from './health/health.controller';
import { MeController } from './me/me.controller';
import { AUTH_ADMIN, SupabaseAuthAdmin } from './team/auth-admin';
import { TeamController } from './team/team.controller';
import { TeamService } from './team/team.service';

// Domain modules (beneficiaries, visits, triage, impact, network…) are added here as the
// build plan reaches them. Each owns its tables and exposes a service; no cross-module SQL.
@Module({
  imports: [DbModule],
  controllers: [HealthController, MeController, CasesController, TeamController],
  providers: [
    {
      provide: TokenVerifier,
      useFactory: () => {
        const c = loadConfig();
        return new TokenVerifier({ supabaseUrl: c.SUPABASE_URL, jwtSecret: c.SUPABASE_JWT_SECRET });
      },
    },
    {
      // null when no secret key is configured: team endpoints then explain what to add.
      provide: AUTH_ADMIN,
      useFactory: () => {
        const c = loadConfig();
        return c.SUPABASE_SERVICE_ROLE_KEY ? new SupabaseAuthAdmin(c.SUPABASE_URL, c.SUPABASE_SERVICE_ROLE_KEY) : null;
      },
    },
    IdentityGuard,
    AuthGuard,
    CasesService,
    TeamService,
  ],
})
export class AppModule {}
