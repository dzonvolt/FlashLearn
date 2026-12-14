import { Timer, ShieldAlert } from 'lucide-react';
import { useSettings } from '../contexts/SettingsContext';
import { validMistakeLimit, validSeconds } from '../quizRules';

export function SetRules({ set }: { set: { secondsPerAnswer?: number; maxMistakes?: number } }) {
  const { t } = useSettings();
  const { secondsPerAnswer, maxMistakes } = set;
  if (!validSeconds(secondsPerAnswer) && !validMistakeLimit(maxMistakes)) return null;
  return <ul className="flex flex-wrap gap-2 mb-3">
    {validSeconds(secondsPerAnswer) && <li className="inline-flex items-center gap-1.5 rounded-md bg-blue-50 px-2 py-1 text-sm text-blue-900">
      <Timer className="size-4 shrink-0" aria-hidden="true" />{t('catalog.speedrun', { n: secondsPerAnswer })}
    </li>}
    {validMistakeLimit(maxMistakes) && <li className="inline-flex items-center gap-1.5 rounded-md bg-amber-100 px-2 py-1 text-sm text-amber-900">
      <ShieldAlert className="size-4 shrink-0" aria-hidden="true" />{t('catalog.mistakes', { n: maxMistakes })}
    </li>}
  </ul>;
}
