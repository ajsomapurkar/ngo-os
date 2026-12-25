import { render } from '@testing-library/react-native';
import { ReactElement } from 'react';
import { Api, CaseRow, Workspace } from '../src/lib/api';
import { Role } from '../src/lib/roles';
import { AuthContext } from '../src/state/auth';
import { CommunityProvider } from '../src/state/community';
import { DEFAULT_SETTINGS, Settings, SettingsProvider } from '../src/state/settings';
import { ThemeProvider } from '../src/theme/ThemeProvider';

export const sampleCases: CaseRow[] = [
  { id: 'aaaa1111-0000-0000-0000-000000000001', beneficiary_id: 'b1', category: 'health.followup', status: 'open', owner_user_id: 'u1', version: 1, created_at: '2026-11-20T10:00:00Z' },
  { id: 'bbbb2222-0000-0000-0000-000000000002', beneficiary_id: 'b2', category: 'education.scholarship', status: 'open', owner_user_id: 'u1', version: 1, created_at: '2026-11-21T10:00:00Z' },
  { id: 'cccc3333-0000-0000-0000-000000000003', beneficiary_id: 'b3', category: 'livelihoods', status: 'closed', owner_user_id: 'u1', version: 1, created_at: '2026-11-01T10:00:00Z' },
];

export function mockApi(overrides: Partial<Api> = {}): Api {
  return {
    activate: jest.fn(async () => ({ acceptedInvites: 0, workspaces: [] })),
    me: jest.fn(async () => ({ workspaces: [] })),
    cases: jest.fn(async () => sampleCases),
    ...overrides,
  } as Api;
}

interface Opts {
  role?: Role;
  api?: Api;
  settings?: Settings;
  signIn?: jest.Mock;
  signOut?: jest.Mock;
  workspaces?: Workspace[];
}

export async function renderApp(ui: ReactElement, opts: Opts = {}) {
  const workspace: Workspace = { org_id: 'org-1', org_name: 'Demo Seva Trust', role: opts.role ?? 'field_worker' };
  const auth = {
    status: 'ready' as const,
    email: 'asha.k@example.org',
    workspace,
    workspaces: opts.workspaces ?? [workspace],
    api: opts.api ?? mockApi(),
    error: null,
    signIn: opts.signIn ?? jest.fn(async () => null),
    signOut: opts.signOut ?? jest.fn(async () => undefined),
    selectWorkspace: jest.fn(async () => undefined),
    reloadWorkspaces: jest.fn(async () => undefined),
  };
  const utils = await render(
    <SettingsProvider initial={opts.settings ?? DEFAULT_SETTINGS}>
      <ThemeProvider>
        <AuthContext.Provider value={auth}>
          <CommunityProvider>{ui}</CommunityProvider>
        </AuthContext.Provider>
      </ThemeProvider>
    </SettingsProvider>,
  );
  return { ...utils, auth };
}
