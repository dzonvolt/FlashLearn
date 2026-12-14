import { errorMessage } from '../dataRepository';
import { useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { Button } from './ui/button';
import { dataRepository } from '../dataRepository';
import { useSettings } from '../contexts/SettingsContext';
import { ImageWithFallback } from './ImageWithFallback';
import { toast } from 'sonner';

export function FilePicker({ image, label, onUploaded, invalid }: {
  image: string; label: string; invalid?: boolean;
  onUploaded: (value: { image: string; imageFileId: string }) => void;
}) {
  const { t } = useSettings();
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  return <div className="space-y-2">
    <Button type="button" variant="outline" className="min-h-11 w-full border-dashed" disabled={busy} aria-invalid={invalid} onClick={() => input.current?.click()}>
      <ImagePlus aria-hidden="true" />{t(busy ? 'api.uploading' : 'api.imageFile')}
    </Button>
      <input ref={input} hidden type="file" accept="image/*" disabled={busy} onChange={async event => {
        const file = event.target.files?.[0]; event.target.value = '';
        if (!file) return;
        if (!file.type.startsWith('image/')) { toast.error(t('api.uploadError')); return; }
        setBusy(true);
        try { onUploaded(await dataRepository.upload(file)); } catch (error) { toast.error(errorMessage(error, t, 'api.uploadError')); } finally { setBusy(false); }
      }} />
    {busy && <p role="status" className="text-sm">{t('api.uploading')}</p>}
    {image && <div className="h-32 rounded-lg bg-gray-50"><ImageWithFallback key={image} src={image} alt={label || t('create.preview')} className="size-full object-contain" /></div>}
  </div>;
}
