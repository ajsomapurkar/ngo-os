import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Api, ApiError, createApi, createDirectApi, Workspace } from '../lib/api';
import { readConfig } from '../lib/config';
import { isRole } from '../lib/roles';
import { getSupabase } from '../lib/supabase';

export type AuthStatus = 'loading' | 'unconfigured' | 'signedOut' | 'needsWorkspace' | 'ready';

const WORKSPACE_KEY = 'ngo-os.workspace.v1';

interface AuthCtx {
  status: AuthStatus;
  email: string | null;
  workspace: Workspace | null;
  workspaces: Workspace[];
  api: Api | null;
  error: string | null;
  signIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  selectWorkspace: (ws: Workspace) => Promise<void>;
  reloadWorkspaces: () => Promise<void>;
}

const Ctx = createContext<AuthCtx | null>(null);

export function parseStoredWorkspace(raw: string | null): Workspace | null {
  if (!raw) return null;
  try {
    const w = JSON.parse(raw);
    return w && typeof w.org_id === 'string' && typeof w.org_name === 'string' && isRole(w.role) ? w : null;
  } catch {
    return null;
  }
}

const FRIENDLY_AUTH: Record<string, string> = {
  'Invalid login credentials': 'Email or password is incorrect.',
  'Email not confirmed': 'This account is not confirmed yet. Ask your NGO admin.',
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const supabase = getSupabase();
  const { config } = readConfig();
  const [session, setSession] = useState<Session | null>(null);
  const [status, setStatus] = useState<AuthStatus>(supabase ? 'loading' : 'unconfigured');
  const [workspace, setWs] = useState<Workspace | null>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [error, setError] = useState<string | null>(null);
  const wsRef = useRef<Workspace | null>(null);
  wsRef.current = workspace;

  const api = useMemo(() => {
    if (!supabase || !config) return null;
    const getOrgId = () => wsRef.current?.org_id ?? null;
    if (!config.apiUrl) {
      return createDirectApi({ rpc: (fn, args, signal) => supabase.rpc(fn, args).abortSignal(signal), getOrgId });
    }
    return createApi({
      baseUrl: config.apiUrl,
      getToken: async () => (await supabase.auth.getSession()).data.session?.access_token ?? null,
      getOrgId: () => wsRef.current?.org_id ?? null,
    });
  }, [supabase, config?.apiUrl]); // eslint-disable-line react-hooks/exhaustive-deps

  const resolveWorkspaces = useCallback(async () => {
    if (!api) return;
    setError(null);
    try {
      const { workspaces: list } = await api.activate();
      setWorkspaces(list);
      const stored = parseStoredWorkspace(await AsyncStorage.getItem(WORKSPACE_KEY));
      // Re-validate the stored choice against the server: membership may have been removed.
      const match = stored ? list.find((w) => w.org_id === stored.org_id) : undefined;
      const pick = match ?? (list.length === 1 ? list[0] : undefined);
      if (pick) {
        setWs(pick);
        await AsyncStorage.setItem(WORKSPACE_KEY, JSON.stringify(pick));
        setStatus('ready');
      } else {
        setWs(null);
        setStatus('needsWorkspace');
      }
    } catch (e) {
      setError(e instanceof ApiError ? e.friendly : 'Could not load your workspaces.');
      setStatus('needsWorkspace');
    }
  }, [api]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      if (data.session) resolveWorkspaces();
      else setStatus('signedOut');
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === 'SIGNED_OUT') {
        setWs(null);
        setWorkspaces([]);
        setStatus('signedOut');
      }
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [supabase, resolveWorkspaces]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (!supabase) return 'The app is not configured yet.';
      const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (err) return FRIENDLY_AUTH[err.message] ?? err.message;
      setStatus('loading');
      await resolveWorkspaces();
      return null;
    },
    [supabase, resolveWorkspaces],
  );

  const signOut = useCallback(async () => {
    await AsyncStorage.removeItem(WORKSPACE_KEY);
    await supabase?.auth.signOut();
    setWs(null);
    setStatus('signedOut');
  }, [supabase]);

  const selectWorkspace = useCallback(async (ws: Workspace) => {
    setWs(ws);
    await AsyncStorage.setItem(WORKSPACE_KEY, JSON.stringify(ws));
    setStatus('ready');
  }, []);

  const value = useMemo<AuthCtx>(
    () => ({
      status,
      email: session?.user.email ?? null,
      workspace,
      workspaces,
      api,
      error,
      signIn,
      signOut,
      selectWorkspace,
      reloadWorkspaces: resolveWorkspaces,
    }),
    [status, session, workspace, workspaces, api, error, signIn, signOut, selectWorkspace, resolveWorkspaces],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

/** For tests and previews: provide a fixed auth state. */
export const AuthContext = Ctx;
