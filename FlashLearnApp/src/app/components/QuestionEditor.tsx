import { Plus, Trash2 } from 'lucide-react';
import type { CustomQuestion, FlashcardItem } from '../contexts/FlashcardContext';
import { useSettings } from '../contexts/SettingsContext';
import { FilePicker } from './FilePicker';
import { Button } from './ui/button';
import { Input } from './ui/input';

const newOption = (): FlashcardItem => ({ id: crypto.randomUUID(), label: '', image: '' });

export function QuestionEditor({ questions, onChange, submitted }: {
  questions: CustomQuestion[];
  onChange: React.Dispatch<React.SetStateAction<CustomQuestion[]>>;
  submitted: boolean;
}) {
  const { t } = useSettings();
  const update = (id: string, patch: Partial<CustomQuestion>) => onChange(questions.map(q => q.id === id ? { ...q, ...patch } : q));
  return <section className="mt-6 space-y-4" aria-labelledby="custom-questions-heading">
    <h3 id="custom-questions-heading" className="text-lg font-semibold text-gray-800">{t('quiz.customQuestions')}</h3>
    <p className="text-sm text-gray-700">{t('quiz.customHint')}</p>
    {questions.map((q, index) => <fieldset key={q.id} className="min-w-0 space-y-3 rounded-xl border border-gray-200 bg-white p-4">
      <legend className="px-2 font-medium text-gray-800">{t('quiz.customNumber', { n: index + 1 })}</legend>
      <label className="block text-sm text-gray-800">
        {t('quiz.prompt')}
        <Input className="mt-1 min-h-11" maxLength={50} value={q.prompt} aria-invalid={submitted && !q.prompt.trim()} onChange={e => update(q.id, { prompt: e.target.value })} />
      </label>
      {q.options.map((option, i) => {
        const setField = (key: 'label' | 'image', value: string) => update(q.id, { options: q.options.map(o => o.id === option.id ? { ...o, [key]: value } : o) });
        return <fieldset key={option.id} className="min-w-0 space-y-2 rounded-lg border border-gray-200 p-3">
          <legend className="px-1 text-sm text-gray-800">{t('quiz.option', { n: i + 1 })}</legend>
          <label className="block text-sm text-gray-800">{t('create.label')}<Input className="mt-1 min-h-11" maxLength={40} value={option.label} aria-invalid={submitted && !option.label.trim()} onChange={e => setField('label', e.target.value)} /></label>
          <FilePicker image={option.image} label={option.label} invalid={submitted && !option.imageFileId} onUploaded={value => onChange(current => current.map(question => question.id === q.id ? { ...question, options: question.options.map(item => item.id === option.id ? { ...item, ...value } : item) } : question))} />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex min-h-11 items-center gap-2 text-sm text-gray-800">
              <span className="relative inline-flex size-5 shrink-0">
                <input type="radio" name={`answer-${q.id}`} checked={q.correctId === option.id} onChange={() => update(q.id, { correctId: option.id })} className="peer size-5 cursor-pointer appearance-none rounded-full border-2 border-slate-400 bg-white checked:border-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:border-slate-400 dark:bg-slate-800 dark:checked:border-indigo-300 forced-colors:appearance-auto" />
                <span aria-hidden="true" className="pointer-events-none absolute inset-0 m-auto hidden size-2 rounded-full bg-indigo-600 peer-checked:block dark:bg-indigo-300 forced-colors:!hidden" />
              </span>{t('quiz.correctOption')}
            </label>
            {q.options.length > 2 && <Button variant="ghost" className="min-h-11 min-w-11" aria-label={t('create.removeCard')} onClick={() => {
              const options = q.options.filter(o => o.id !== option.id);
              update(q.id, { options, correctId: q.correctId === option.id ? options[0].id : q.correctId });
            }}><Trash2 aria-hidden="true" /></Button>}
          </div>
        </fieldset>;
      })}
      <div className="flex flex-wrap gap-2">
        {q.options.length < 4 && (
          <Button 
            variant="outline" 
            className="min-h-11 only:w-full" 
            onClick={() => update(q.id, { options: [...q.options, newOption()] })}
          >
            {t('quiz.addOption')}
          </Button>
        )}
        <Button 
          variant="outline" 
          className="min-h-11 only:w-full" 
          onClick={() => onChange(questions.filter(item => item.id !== q.id))}
        >
          {t('quiz.removeQuestion')}
        </Button>
      </div>
    </fieldset>)}
    <Button variant="outline" className="w-full min-h-11 border-dashed" onClick={() => {
      const options = [newOption(), newOption()];
      onChange([...questions, { id: crypto.randomUUID(), prompt: '', options, correctId: options[0].id }]);
    }}><Plus aria-hidden="true" />{t('quiz.addQuestion')}</Button>
  </section>;
}
