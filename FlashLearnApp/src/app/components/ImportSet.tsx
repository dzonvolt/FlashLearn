import { errorMessage } from '../dataRepository';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Download, ArrowRight, Loader2 } from 'lucide-react';
import { usePageContext } from './Root';
import { useSettings } from '../contexts/SettingsContext';
import { dataRepository } from '../dataRepository';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { toast } from 'sonner';

export function ImportSet() {
  const { catalog } = usePageContext();
  const { t } = useSettings();
  const [params, setParams] = useSearchParams();
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const consumed = useRef<string | null>(null);
  const save = async (query: URLSearchParams) => {
    const id = query.get('set');
    if (!id) { setError(t('shared.err.noData')); return; }
    if (catalog.some(set => set.id === id && set.saved)) { toast.info(t('browse.have')); return; }
    setBusy(true); setError('');
    try { await dataRepository.saveSet(id, query.get('key')); setUrl(''); toast.success(t('shared.imported')); }
    catch (error) { toast.error(errorMessage(error, t, 'api.importError')); }
    finally { setBusy(false); }
  };
  const payload = params.toString();
  useEffect(() => {
    if ((!params.has('set') && !params.has('import')) || consumed.current === payload) return;
    consumed.current = payload;
    void save(params);
    const next = new URLSearchParams(params);
    next.delete('set'); next.delete('key'); next.delete('import');
    setParams(next, { replace: true });
  }, [payload]);
  const importSet = () => {
    if (busy) return;
    if (!url.trim()) return setError(t('shared.err.empty'));
    try { void save(new URL(url.trim()).searchParams); }
    catch { setError(t('shared.err.url')); }
  };

  return (
    <section className="bg-white rounded-xl shadow-md border border-gray-200 p-5 mb-6">
      <h3 className="font-semibold text-lg text-gray-800 mb-3 flex items-center gap-2">
        <Download className="w-5 h-5 shrink-0" aria-hidden="true" />
        {t('shared.importTitle')}
      </h3>
      <form noValidate onSubmit={e => { e.preventDefault(); importSet(); }}>
        <div className="relative flex items-center">
          <Input
            type="url"
            inputMode="url"
            value={url}
            aria-label={t('shared.pastePh')}
            aria-invalid={!!error}
            aria-describedby={error ? 'import-error' : undefined}
            onChange={e => { setUrl(e.target.value); setError(''); }}
            placeholder={t('shared.pastePh')}
            className="w-full min-h-11 pr-13"
          />
          <Button
            disabled={busy || !url.trim()}
            type="submit"
            aria-label={t('shared.import')}
            title={t('shared.import')}
            className="absolute inset-y-0 right-0 w-11 h-full rounded-l-none px-0 flex items-center justify-center bg-gray-500"
          >
            {busy ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            )}
          </Button>
        </div>
      </form>
      {error && (
        <p id="import-error" role="alert" className="mt-2 text-sm text-red-600">
          {error}
        </p>
      )}
    </section>
  );
}
