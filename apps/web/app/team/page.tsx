'use client';

import { useRouter } from 'next/navigation';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { api, ApiError, getWorkspace, Member, Role, tempPassword, Workspace } from '../../lib/api';
import { ROLE_LABEL } from '../../lib/brand';
import { supabase } from '../../lib/supabase';

const ROLES: Role[] = ['field_worker', 'supervisor', 'program_manager', 'org_admin'];

export default function TeamPage() {
  const router = useRouter();
  const [ws, setWs] = useState<Workspace | null>(null);
  const [members, setMembers] = useState<Member[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ displayName: '', email: '', role: 'field_worker' as Role, password: '' });

  const load = useCallback(async () => {
    try {
      setMembers((await api.team()).members);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return router.replace('/login');
      setError(e instanceof Error ? e.message : 'Could not load the team');
    }
  }, [router]);

  useEffect(() => {
    (async () => {
      const { data } = await supabase().auth.getSession();
      const w = getWorkspace();
      if (!data.session || !w) return router.replace('/login');
      setWs(w);
      setForm((f) => ({ ...f, password: tempPassword() }));
      if (w.role === 'org_admin') load();
    })();
  }, [router, load]);

  async function addMember(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await api.addMember(form);
      setNotice(
        res.createdAccount
          ? `${form.displayName} can now sign in with ${form.email} and the temporary password ${form.password}. Share it privately.`
          : res.note,
      );
      setForm({ displayName: '', email: '', role: form.role, password: tempPassword() });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not add this person');
    } finally {
      setBusy(false);
    }
  }

  async function update(m: Member, change: { role?: Role; status?: 'active' | 'suspended' }) {
    setError(null);
    setNotice(null);
    try {
      await api.updateMember(m.user_id, change);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update');
    }
  }

  async function resetPassword(m: Member) {
    setError(null);
    setNotice(null);
    const password = tempPassword();
    try {
      await api.updateMember(m.user_id, { password });
      setNotice(`New temporary password for ${m.display_name}: ${password}. Share it privately.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not reset the password');
    }
  }

  if (ws && ws.role !== 'org_admin') {
    return (
      <main>
        <h1>Team</h1>
        <p className="lead">Only NGO admins can manage the team.</p>
      </main>
    );
  }

  return (
    <main>
      <h1>Team</h1>
      <p className="lead">Add staff, set their role, and pause access when someone leaves.</p>

      {notice && <p className="notice" role="status">{notice}</p>}
      {error && <p className="error" role="alert">{error}</p>}

      <section className="card">
        <h2>Add a person</h2>
        <form onSubmit={addMember} className="form-row">
          <label className="field">
            Name
            <input required maxLength={100} value={form.displayName}
              onChange={(e) => setForm({ ...form, displayName: e.target.value })} />
          </label>
          <label className="field">
            Email
            <input type="email" required value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </label>
          <label className="field">
            Role
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
              {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
            </select>
          </label>
          <label className="field">
            Temporary password
            <div className="inline">
              <input required minLength={8} value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })} />
              <button type="button" className="secondary" onClick={() => setForm({ ...form, password: tempPassword() })}>
                New
              </button>
            </div>
          </label>
          <button className="primary" disabled={busy}>{busy ? 'Adding…' : 'Add to team'}</button>
        </form>
      </section>

      <section className="card">
        <h2>People</h2>
        {members === null && !error && <p className="muted">Loading…</p>}
        {members && (
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Access</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.user_id} className={m.status === 'suspended' ? 'dimmed' : undefined}>
                  <td>{m.display_name}</td>
                  <td>{m.email ?? m.phone ?? '–'}</td>
                  <td>
                    <select aria-label={`Role for ${m.display_name}`} value={m.role}
                      onChange={(e) => update(m, { role: e.target.value as Role })}>
                      {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                    </select>
                  </td>
                  <td><span className={`pill ${m.status === 'active' ? 'open' : 'closed'}`}>{m.status === 'active' ? 'Active' : 'Paused'}</span></td>
                  <td className="actions">
                    <button className="link small" onClick={() => update(m, { status: m.status === 'active' ? 'suspended' : 'active' })}>
                      {m.status === 'active' ? 'Pause access' : 'Restore access'}
                    </button>
                    <button className="link small" onClick={() => resetPassword(m)}>Reset password</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}
