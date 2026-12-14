import { errorMessage } from '../dataRepository';
import { useEffect, useRef, useState } from 'react';
import { QuestionEditor } from './QuestionEditor';
import { useFlashcards, type CustomQuestion } from '../contexts/FlashcardContext';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { motion } from 'motion/react';
import { Plus, X, Save } from 'lucide-react';
import { toast } from 'sonner';
import { useBeforeUnload, useBlocker, useNavigate } from 'react-router';
import { useSettings } from '../contexts/SettingsContext';
import { FilePicker } from './FilePicker';
import type { TKey } from '../i18n';
import { validSeconds, validMistakeLimit, validQuestionCount, MAX_QUESTIONS, QUESTION_COUNT } from '../quizRules';

interface CardInput {
  id: string;
  label: string;
  image: string;
  imageFileId?: string;
}

const NAME_MAX = 50;
const DESC_MAX = 200;
const LABEL_MAX = 40;

const FieldError = ({ message }: { message?: TKey | '' }) => {
  const { t } = useSettings();
  if (!message) return null;
  return (
    <p role="alert" className="mt-1 text-sm text-red-600">
      {t(message)}
    </p>
  );
};

export const Create = () => {
  const { addSet } = useFlashcards();
  const { t } = useSettings();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [cards, setCards] = useState<CardInput[]>([{ id: '1', label: '', image: '' }]);
  const [submitted, setSubmitted] = useState(false);
  const [isPublic, setIsPublic] = useState(false);
  const [seconds, setSeconds] = useState('');
  const [questions, setQuestions] = useState<CustomQuestion[]>([]);
  const [count, setCount] = useState(String(QUESTION_COUNT));
  const countInvalid = !validQuestionCount(Number(count));
  const questionsInvalid = questions.some(q => !q.prompt.trim() || q.options.some(option => !option.label.trim() || !option.imageFileId));
  const [mistakes, setMistakes] = useState('');
  const secondsInvalid = seconds !== '' && !validSeconds(Number(seconds));
  const mistakesInvalid = mistakes !== '' && (!validMistakeLimit(Number(mistakes)) || Number(mistakes) > Number(count));
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const saved = useRef(false);
  const dirty = !!(name || description || isPublic || seconds || mistakes ||
    count !== String(QUESTION_COUNT) || questions.length || cards.length !== 1 ||
    cards.some(card => card.label || card.image));
  const blocker = useBlocker(() => dirty && !saved.current);

  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    if (window.confirm(t('create.discardDraft'))) blocker.proceed();
    else blocker.reset();
  }, [blocker, t]);

  useBeforeUnload(event => {
    if (!dirty || saved.current) return;
    event.preventDefault();
    event.returnValue = '';
  });

  const touch = (key: string) => setTouched((prev) => ({ ...prev, [key]: true }));
  const show = (key: string) => submitted || touched[key];

  const addCard = () => {
    setCards([...cards, { id: Date.now().toString(), label: '', image: '' }]);
  };

  const removeCard = (id: string) => {
    if (cards.length > 1) {
      setCards(cards.filter((card) => card.id !== id));
    }
  };

  const updateCard = (id: string, field: 'label' | 'image', value: string) => {
    setCards(cards.map((card) => (card.id === id ? { ...card, [field]: value } : card)));
  };

  const nameError: TKey | '' = !name.trim() ? 'create.err.name' : name.trim().length > NAME_MAX ? 'create.err.nameLong' : '';
  const descError: TKey | '' = !description.trim()
    ? 'create.err.desc'
    : description.trim().length > DESC_MAX
      ? 'create.err.descLong'
      : '';

  // Cards that are completely empty are ignored; partially filled ones are errors.
  const isBlank = (c: CardInput) => !c.label.trim() && !c.image.trim();
  const labelCounts = new Map<string, number>();
  cards.forEach((c) => {
    const key = c.label.trim().toLowerCase();
    if (key) labelCounts.set(key, (labelCounts.get(key) ?? 0) + 1);
  });

  const cardErrors = (c: CardInput, index: number): { label: TKey | ''; image: TKey | '' } => {
    const blankIgnored = isBlank(c) && !(submitted && cards.length === 1) && !(touched[`l${c.id}`] || touched[`i${c.id}`]);
    if (blankIgnored) return { label: '', image: '' };
    const label = c.label.trim();
    const image = c.image.trim();
    return {
      label: !label
        ? 'create.err.label'
        : label.length > LABEL_MAX
          ? 'create.err.labelLong'
          : (labelCounts.get(label.toLowerCase()) ?? 0) > 1
            ? 'create.err.labelDup'
            : '',
      image: !c.imageFileId ? 'create.err.image' : '',
    };
  };

  const validCards = cards.filter((c) => {
    const e = cardErrors({ ...c }, 0);
    return !isBlank(c) && !e.label && !e.image;
  });

  const [saving, setSaving] = useState(false);
  const handleSave = async () => {
    if (saving) return;
    setSubmitted(true);

    const hasCardErrors = cards.some((c) => {
      if (isBlank(c)) return false;
      const e = cardErrors(c, 0);
      return !!(e.label || e.image);
    });

    if (nameError || descError || hasCardErrors || secondsInvalid || mistakesInvalid || countInvalid || questionsInvalid) {
      toast.error(t('create.err.fix'));
      return;
    }

    if ((validCards.length > 0 && validCards.length < 4) || (!validCards.length && !questions.length)) {
      toast.error(t('create.err.min4'));
      return;
    }

    setSaving(true);
    try { await addSet({
      name: name.trim(),
      description: description.trim(),
      items: validCards.map((card) => ({
        id: card.id,
        label: card.label.trim(),
        image: card.image,
        imageFileId: card.imageFileId,
      })),
      questions: questions.map(q => ({ ...q, prompt: q.prompt.trim(), options: q.options.map(option => ({ ...option, label: option.label.trim(), image: option.image.trim() })) })),
      questionCount: Number(count),
      isShared: false,
      visibility: isPublic ? 'public' : 'private',
      secondsPerAnswer: seconds !== '' ? Number(seconds) : undefined,
      maxMistakes: mistakes !== '' ? Number(mistakes) : undefined,
    });

    } catch (error) { toast.error(errorMessage(error, t)); return; } finally { setSaving(false); }
    toast.success(t('create.success'));

    setName('');
    setDescription('');
    setCards([{ id: Date.now().toString(), label: '', image: '' }]);
    setSubmitted(false);
    setTouched({});

    saved.current = true;
    navigate('/');
  };

  return (
    <div className="h-full overflow-auto pb-32">
      <div className="p-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">{t('create.title')}</h2>

        <fieldset className="bg-white rounded-xl border border-gray-200 p-5 mb-6 space-y-4">
          <legend className="font-semibold text-gray-800 px-2">{t('create.parameters')}</legend>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">{t('create.name')} *</label>
            <Input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => touch('name')}
              placeholder={t('create.namePh')}
              className="w-full"
              maxLength={NAME_MAX + 10}
              aria-invalid={!!(show('name') && nameError)}
            />
            <div className="flex justify-between">
              <FieldError message={show('name') ? nameError : ''} />
              <span className="ml-auto mt-1 text-xs text-gray-500">
                {name.trim().length}/{NAME_MAX}
              </span>
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">{t('create.desc')} *</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onBlur={() => touch('desc')}
              placeholder={t('create.descPh')}
              className="w-full"
              rows={3}
              maxLength={DESC_MAX + 20}
              aria-invalid={!!(show('desc') && descError)}
            />
            <div className="flex justify-between">
              <FieldError message={show('desc') ? descError : ''} />
              <span className="ml-auto mt-1 text-xs text-gray-500">
                {description.trim().length}/{DESC_MAX}
              </span>
            </div>
          </div>
          <label className="block text-sm text-gray-800">
            {t('catalog.visibility')}
            <select value={isPublic ? 'public' : 'private'} onChange={e => setIsPublic(e.target.value === 'public')} className="mt-2 block w-full min-h-11 rounded-md border border-slate-500 bg-transparent text-gray-800 px-3 focus-visible:ring-2">
              <option value="private">{t('catalog.private')}</option>
              <option value="public">{t('catalog.public')}</option>
            </select>
          </label>
          <p className="text-sm text-gray-600">{t('catalog.privacy')}</p>
        </fieldset>

        <fieldset className="bg-white rounded-xl border border-gray-200 p-5 mb-6 space-y-4">
          <legend className="font-semibold text-gray-800 px-2">{t('quiz.rules')}</legend>
          <label className="block text-sm text-gray-800">
            {t('quiz.seconds')}
            <Input type="number" min={1} max={300} step={1} value={seconds} onChange={e => setSeconds(e.target.value)} placeholder={t('quiz.unlimited')} aria-invalid={submitted && secondsInvalid} className="mt-2 min-h-11" />
          </label>
          <FieldError message={submitted && secondsInvalid ? 'quiz.secondsError' : ''} />
          <label className="block text-sm text-gray-800">
            {t('quiz.count')}
            <Input type="number" min={1} max={MAX_QUESTIONS} step={1} value={count} onChange={e => setCount(e.target.value)} aria-invalid={submitted && countInvalid} className="mt-2 min-h-11" />
          </label>
          <FieldError message={submitted && countInvalid ? 'quiz.countError' : ''} />
          <label className="block text-sm text-gray-800">
            {t('quiz.maxMistakes')}
            <Input type="number" min={0} max={Number(count) || QUESTION_COUNT} step={1} value={mistakes} onChange={e => setMistakes(e.target.value)} placeholder={t('quiz.unlimited')} aria-invalid={submitted && mistakesInvalid} className="mt-2 min-h-11" />
          </label>
          <FieldError message={submitted && mistakesInvalid ? 'quiz.mistakesError' : ''} />
        </fieldset>

        <div className="space-y-4 mb-6">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold text-lg text-gray-800">{t('create.cards', { n: cards.length })}</h3>
            <p className={`text-sm ${submitted && validCards.length < 4 && (validCards.length > 0 || !questions.length) ? 'text-red-600' : 'text-gray-600'}`}>
              {t('create.min4')}
            </p>
          </div>

          {cards.map((card, index) => {
            const errors = cardErrors(card, index);
            const labelShown = (show(`l${card.id}`) || submitted) && errors.label;
            const imageShown = (show(`i${card.id}`) || submitted) && errors.image;

            return (
              <motion.div
                key={card.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-xl shadow-md border border-gray-200 p-5"
              >
                <div className="flex items-start justify-between mb-4">
                  <h4 className="font-medium text-gray-700">{t('create.card', { n: index + 1 })}</h4>
                  {cards.length > 1 && (
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={t('create.removeCard')}
                      onClick={() => removeCard(card.id)}
                      className="text-red-600 hover:bg-red-50"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  )}
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">{t('create.label')} *</label>
                    <Input
                      type="text"
                      value={card.label}
                      onChange={(e) => updateCard(card.id, 'label', e.target.value)}
                      onBlur={() => touch(`l${card.id}`)}
                      placeholder={t('create.labelPh')}
                      maxLength={LABEL_MAX + 10}
                      aria-invalid={!!labelShown}
                    />
                    <FieldError message={labelShown ? errors.label : ''} />
                  </div>

                  <FilePicker image={card.image} label={card.label} invalid={!!imageShown} onUploaded={value => setCards(current => current.map(item => item.id === card.id ? { ...item, ...value } : item))} />
                  <FieldError message={imageShown ? errors.image : ''} />
                </div>
              </motion.div>
            );
          })}

          <Button onClick={addCard} variant="outline" className="w-full border-dashed border-2 py-6">
            <Plus className="w-5 h-5 mr-2" />
            {t('create.add')}
          </Button>
        </div>
        <QuestionEditor questions={questions} onChange={setQuestions} submitted={submitted} />
        <FieldError message={submitted && questionsInvalid ? 'quiz.customInvalid' : ''} />
      </div>

      <div className="fixed bottom-20 left-0 right-0 px-6">
        <Button onClick={handleSave} disabled={saving} className="w-full py-6" size="lg">
          <Save className="w-5 h-5 mr-2" />
          {t(saving ? 'api.saving' : 'create.save')}
        </Button>
      </div>
    </div>
  );
};
