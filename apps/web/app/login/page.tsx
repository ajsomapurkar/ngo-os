'use client';

import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { api, setWorkspace, Workspace } from '../../lib/api';
import { brand, ROLE_LABEL } from '../../lib/brand';
import { supabase } from '../../lib/supabase';

type Step = 'signin' | 'working' | 'pick' | 'none';

export default function LoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const finishing = useRef(false);

  // Already signed in: skip straight to the workspace.
  useEffect(() => {
    supabase()
      .auth.getSession()
      .then(({ data }) => {
        if (data.session) finishSignIn();
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function finishSignIn() {
    if (finishing.current) return;
    finishing.current = true;
    setStep('working');
    setError(null);
    try {
      const { workspaces } = await api.activate();
      if (workspaces.length === 1) {
        setWorkspace(workspaces[0]);
        router.replace('/');
        return;
      }
      setWorkspaces(workspaces);
      setStep(workspaces.length ? 'pick' : 'none');
    } catch (e) {
      finishing.current = false;
      setStep('signin');
      setError(e instanceof Error ? e.message : 'Could not finish sign-in');
    }
  }

  async function signIn(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setStep('working');
    const { error } = await supabase().auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setStep('signin');
      return setError(
        /invalid/i.test(error.message) ? 'Wrong email or password.' : error.message,
      );
    }
    await finishSignIn();
  }

  async function signOut() {
    await supabase().auth.signOut();
    setWorkspace(null);
    finishing.current = false;
    setPassword('');
    setStep('signin');
  }

  return (
    <main className="auth">
      <section className="card auth-card">
        <div className="auth-brand">
          {brand.logoUrl ? <img src={brand.logoUrl} alt="" className="logo" /> : <span className="logo-mark">{brand.name.charAt(0)}</span>}
          <div>
            <div className="auth-name">{brand.name}</div>
            <div className="auth-tagline">{brand.tagline}</div>
          </div>
        </div>

        {(step === 'signin' || step === 'working') && (
          <form onSubmit={signIn} className="form">
            <h1>Sign in</h1>
            <label className="field">
              Email
              <input type="email" autoComplete="username" required placeholder="you@ngo.org"
                value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label className="field">
              Password
              <input type="password" autoComplete="current-password" required minLength={8}
                value={password} onChange={(e) => setPassword(e.target.value)} />
            </label>
            <button className="primary" disabled={step === 'working'}>
              {step === 'working' ? 'Signing in…' : 'Sign in'}
            </button>
            <p className="hint">Forgot your password? Ask your NGO admin to reset it.</p>
          </form>
        )}

        {step === 'pick' && (
          <div className="form">
            <h1>Choose a workspace</h1>
            {workspaces.map((w) => (
              <button key={w.org_id} className="choice" onClick={() => { setWorkspace(w); router.replace('/'); }}>
                <strong>{w.org_name}</strong>
                <span>{ROLE_LABEL[w.role] ?? w.role}</span>
              </button>
            ))}
          </div>
        )}

        {step === 'none' && (
          <div className="form">
            <h1>No workspace yet</h1>
            <p className="hint">
              Your account works, but it is not part of any NGO, or your access is paused. Ask your NGO admin to
              add you from the Team page.
            </p>
            <button className="link" onClick={signOut}>Sign out</button>
          </div>
        )}

        {error && <p className="error" role="alert">{error}</p>}
      </section>
    </main>
  );
}
