'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { getWorkspace, onWorkspaceChange, Role, setWorkspace, Workspace } from '../lib/api';
import { brand, ROLE_LABEL } from '../lib/brand';
import { supabase } from '../lib/supabase';

const STAFF: Role[] = ['field_worker', 'supervisor', 'program_manager', 'org_admin'];
const LEADS: Role[] = ['supervisor', 'program_manager', 'org_admin'];

/** Menu by role. Items without a page yet show as "Soon". */
const NAV: { label: string; href?: string; roles: Role[] }[] = [
  { label: 'Overview', href: '/', roles: STAFF },
  { label: 'Cases', roles: STAFF },
  { label: 'Tasks', roles: STAFF },
  { label: 'Impact', roles: LEADS },
  { label: 'Network', roles: LEADS },
  { label: 'Reports', roles: ['program_manager', 'org_admin'] },
  { label: 'Team', href: '/team', roles: ['org_admin'] },
];

export function Rail() {
  const pathname = usePathname();
  const router = useRouter();
  const [ws, setWs] = useState<Workspace | null>(null);

  useEffect(() => {
    setWs(getWorkspace());
    return onWorkspaceChange(() => setWs(getWorkspace()));
  }, [pathname]);

  async function signOut() {
    await supabase().auth.signOut();
    setWorkspace(null);
    router.replace('/login');
  }

  if (pathname === '/login') return null;

  return (
    <nav className="rail" aria-label="Main">
      <div className="brand">
        {brand.logoUrl ? <img src={brand.logoUrl} alt="" className="logo" /> : <span className="logo-mark">{brand.name.charAt(0)}</span>}
        <span>{brand.name}</span>
      </div>

      {ws && (
        <>
          <div className="workspace" title="Active workspace">
            <strong>{ws.org_name}</strong>
            <span>{ROLE_LABEL[ws.role] ?? ws.role}</span>
            <button className="link small" onClick={signOut}>Sign out</button>
          </div>
          {NAV.filter((n) => n.roles.includes(ws.role)).map((n) =>
            n.href ? (
              <a key={n.label} href={n.href} className={pathname === n.href ? 'nav active' : 'nav'}>
                {n.label}
              </a>
            ) : (
              <span key={n.label} className="nav disabled" title="Coming soon">
                {n.label} <em>Soon</em>
              </span>
            ),
          )}
        </>
      )}
    </nav>
  );
}
