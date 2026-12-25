import { homeFor } from '../../lib/roles';
import { useAuth } from '../../state/auth';
import { HomeAdmin } from './HomeAdmin';
import { HomeField } from './HomeField';
import { HomeManager } from './HomeManager';
import { HomeSupervisor } from './HomeSupervisor';

/** One Home tab, a different layout per role. The API still limits what each role can read. */
export function HomeScreen() {
  const { workspace } = useAuth();
  if (!workspace) return null;
  switch (homeFor(workspace.role)) {
    case 'field':
      return <HomeField />;
    case 'supervisor':
      return <HomeSupervisor />;
    case 'manager':
      return <HomeManager />;
    case 'admin':
      return <HomeAdmin />;
  }
}
