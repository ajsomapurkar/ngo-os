'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api, ApiError, CaseRow, getWorkspace, Workspace } from '../lib/api';
import { ROLE_LABEL } from '../lib/brand';
import { supabase } from '../lib/supabase';

const STATUS_LABEL: Record<CaseRow['status'], string> = {
  open: 'Open',
  in_progress: 'In progress',
  closed: 'Closed',
};

const COMING = [
  { title: 'Triage queue', body: 'Overdue and urgent follow-ups with the reason, owner and next step. Sprint 8.' },
  { title: 'Impact Ledger', body: 'Program outcomes computed from real records, small groups suppressed. Sprint 10.', verified: true },
  { title: 'Network', body: 'Verified NGO profiles, opportunities and referrals. Opens after Gate 2.' },
];

export default function OverviewPage() {
  const router = useRouter();
  const [workspace, setWs] = useState<Workspace | null>(null);
  const [cases, setCases] = useState<CaseRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase().auth.getSession();
      const ws = getWorkspace();
      if (!data.session || !ws) return router.replace('/login');
      setWs(ws);
      try {
        setCases((await api.cases()).cases);
      } catch (e) {
        if (e instanceof ApiError && (e.status === 401 || e.status === 403)) return router.replace('/login');
        setError(e instanceof Error ? e.message : 'Could not load cases');
      }
    })();
  }, [router]);

  const count = (s: CaseRow['status']) => cases?.filter((c) => c.status === s).length ?? 0;

  return (
    <main>
      <h1>Overview</h1>
      <p className="lead">
        {workspace ? `${workspace.org_name} · signed in as ${ROLE_LABEL[workspace.role] ?? workspace.role}` : 'Loading…'}
      </p>

      {error && <p className="error" role="alert">{error}</p>}

      <div className="stats">
        {(['open', 'in_progress', 'closed'] as const).map((s) => (
          <section key={s} className="card stat">
            <span className="stat-label">{STATUS_LABEL[s]}</span>
            <span className="stat-value">{cases ? count(s) : '–'}</span>
          </section>
        ))}
      </div>

      <section className="card">
        <h2>Recent cases</h2>
        {cases === null && !error && <p className="muted">Loading cases…</p>}
        {cases?.length === 0 && <p className="muted">No cases yet.</p>}
        {cases && cases.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th>Case</th>
                <th>Category</th>
                <th>Status</th>
                <th>Opened</th>
              </tr>
            </thead>
            <tbody>
              {cases.slice(0, 20).map((c) => (
                <tr key={c.id}>
                  <td className="mono">{c.id.slice(0, 8)}</td>
                  <td>{c.category}</td>
                  <td><span className={`pill ${c.status}`}>{STATUS_LABEL[c.status]}</span></td>
                  <td>{new Date(c.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <h2 className="section-title">Coming next</h2>
      <div className="grid">
        {COMING.map((c) => (
          <section key={c.title} className="card">
            <h2>{c.title}</h2>
            <p>{c.body}</p>
            {c.verified && <span className="badge">Verified data only</span>}
          </section>
        ))}
      </div>
    </main>
  );
}
