import { useCallback, useEffect, useRef, useState } from 'react';
import { dataRepository } from '../dataRepository';

export function usePageData(load: (() => Promise<unknown>) | undefined, match?: (path: string) => boolean) {
  const [loading, setLoading] = useState(!!load);
  const [error, setError] = useState<unknown>(null);
  const latestMatch = useRef(match);
  latestMatch.current = match;
  const pending = useRef<Promise<void> | null>(null);
  const queued = useRef(false);
  const refresh = useCallback(() => {
    if (!load) return Promise.resolve();
    if (pending.current) return pending.current;
    setLoading(true); setError(null);
    const call = (async () => {
      do {
        queued.current = false;
        try { await load(); setError(null); }
        catch (error) { setError(error); }
      } while (queued.current);
    })().finally(() => {
      if (pending.current === call) { pending.current = null; setLoading(false); }
    });
    pending.current = call;
    return call;
  }, [load]);
  useEffect(() => {
    void refresh();
    return dataRepository.subscribe(path => {
      if (!latestMatch.current?.(path)) return;
      if (pending.current) queued.current = true;
      else void refresh();
    });
  }, [refresh]);
  return { loading, error, refresh };
}
