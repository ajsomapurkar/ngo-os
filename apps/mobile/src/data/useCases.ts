import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, CaseRow } from '../lib/api';
import { useAuth } from '../state/auth';

export interface CasesState {
  cases: CaseRow[];
  loading: boolean;
  error: string | null;
  lastLoaded: Date | null;
  refresh: () => Promise<void>;
}

/** Live cases from the API, scoped by the server to the user's role (field workers get their own). */
export function useCases(): CasesState {
  const { api, workspace } = useAuth();
  const [cases, setCases] = useState<CaseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastLoaded, setLastLoaded] = useState<Date | null>(null);
  const mounted = useRef(true);

  const refresh = useCallback(async () => {
    if (!api || !workspace) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const rows = await api.cases();
      if (!mounted.current) return;
      setCases(rows);
      setLastLoaded(new Date());
    } catch (e) {
      if (mounted.current) setError(e instanceof ApiError ? e.friendly : 'Could not load cases.');
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, [api, workspace]);

  useEffect(() => {
    mounted.current = true;
    refresh();
    return () => {
      mounted.current = false;
    };
  }, [refresh]);

  return { cases, loading, error, lastLoaded, refresh };
}

export function countByStatus(cases: CaseRow[]) {
  return {
    open: cases.filter((c) => c.status === 'open').length,
    in_progress: cases.filter((c) => c.status === 'in_progress').length,
    closed: cases.filter((c) => c.status === 'closed').length,
  };
}
