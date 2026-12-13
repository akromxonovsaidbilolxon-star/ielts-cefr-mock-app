import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchApplication, persistApplication } from './db';
import type { Application } from './types';

/**
 * Loads the driver's application from Supabase and saves changes back shortly
 * after each edit. Only non-sensitive-by-design values are sent (SSN and bank
 * account are stored as last 4 digits only).
 */
export function useApplication(userId: string | undefined) {
  const [app, setApp] = useState<Application | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const dirty = useRef(false);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    fetchApplication(userId)
      .then((a) => {
        if (active) setApp(a);
      })
      .catch(() => {
        if (active) setLoadError('Could not load your application. Check your connection and refresh.');
      });
    return () => {
      active = false;
    };
  }, [userId]);

  const update = useCallback(
    (patch: Partial<Application> | ((prev: Application) => Application)) => {
      dirty.current = true;
      setApp((prev) => {
        if (!prev) return prev;
        return typeof patch === 'function' ? patch(prev) : { ...prev, ...patch };
      });
    },
    [],
  );

  useEffect(() => {
    if (!app || !dirty.current) return;
    const t = window.setTimeout(() => {
      dirty.current = false;
      persistApplication(app)
        .then(() => setSaveError(null))
        .catch(() => setSaveError('Changes could not be saved. Check your connection.'));
    }, 500);
    return () => window.clearTimeout(t);
  }, [app]);

  return { app, update, loadError, saveError };
}
