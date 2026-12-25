export type Role = 'field_worker' | 'supervisor' | 'program_manager' | 'org_admin';

export const ROLES: Role[] = ['field_worker', 'supervisor', 'program_manager', 'org_admin'];

const RANK: Record<Role, number> = { field_worker: 1, supervisor: 2, program_manager: 3, org_admin: 4 };

export const ROLE_LABEL: Record<Role, string> = {
  field_worker: 'Field worker',
  supervisor: 'Supervisor',
  program_manager: 'Program manager',
  org_admin: 'NGO admin',
};

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as string[]).includes(value);
}

/** True if `role` is at least `min`. Unknown roles get nothing. */
export function atLeast(role: string | undefined, min: Role): boolean {
  return isRole(role) && RANK[role] >= RANK[min];
}

/** Which Home layout a role sees. */
export type HomeKind = 'field' | 'supervisor' | 'manager' | 'admin';

export function homeFor(role: Role): HomeKind {
  switch (role) {
    case 'field_worker':
      return 'field';
    case 'supervisor':
      return 'supervisor';
    case 'program_manager':
      return 'manager';
    case 'org_admin':
      return 'admin';
  }
}
