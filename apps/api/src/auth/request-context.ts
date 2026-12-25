import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export type Role = 'field_worker' | 'supervisor' | 'program_manager' | 'org_admin';

export interface RequestContext {
  userId: string;
  orgId: string;
  role: Role;
  requestId: string;
}

/** Roles that may see every case in the organization, not only assigned ones. */
export function canViewAllCases(role: Role): boolean {
  return role === 'supervisor' || role === 'program_manager' || role === 'org_admin';
}

export const Ctx = createParamDecorator((_: unknown, ctx: ExecutionContext): RequestContext => {
  return ctx.switchToHttp().getRequest().ctx;
});
