import { useCallback, useEffect, useState } from 'react';
import { getApplication, saveApplication } from './db';
import type { Application } from './types';

/**
 * Loads the driver's application and exposes a setter that persists on every
 * change, so progress is never lost even if they close the tab mid-onboarding.
 */
export function useApplication(userId: string | undefined) {
  const [app, setApp] = useState<Application | null>(null);

  useEffect(() => {
    if (!userId) {
      setApp(null);
      return;
    }
    setApp(getApplication(userId));
  }, [userId]);

  const update = useCallback(
    (patch: Partial<Application> | ((prev: Application) => Application)) => {
      setApp((prev) => {
        if (!prev) return prev;
        const next =
          typeof patch === 'function' ? patch(prev) : { ...prev, ...patch };
        return saveApplication(next);
      });
    },
    [],
  );

  return { app, setApp, update };
}
