import { errorMessage } from '../dataRepository';
import { useFlashcards, type FlashcardSet } from '../contexts/FlashcardContext';
import { motion } from 'motion/react';
import { Trash2, Share2, Play, ImageIcon, ChevronDown } from 'lucide-react';
import { Button } from './ui/button';
import { Rating } from './ui/rating';
import { useState } from 'react';
import { toast } from 'sonner';
import { useSettings } from '../contexts/SettingsContext';
import { dataRepository } from '../dataRepository';
import { useAuth } from '../contexts/AuthContext';
import { SetRules } from './SetRules';
import { ImportSet } from './ImportSet';

export const MySets = ({ onLearn }: { onLearn?: (set: FlashcardSet) => void }) => {
  const { sets, deleteSet } = useFlashcards();
  const { t } = useSettings();
  const { user } = useAuth();
  const [expandedSet, setExpandedSet] = useState<string | null>(null);

  const handleDelete = async (id: string, name: string) => {
    if (confirm(t('mySets.deleteConfirm', { name }))) {
      try { await deleteSet(id); toast.success(t('mySets.deleted')); } catch (error) { toast.error(errorMessage(error, t)); }
    }
  };

  const handleShare = async (set: FlashcardSet) => {
    if (!user) return;
    try {
      const shareUrl = dataRepository.createShareLink(set);

      await navigator.clipboard.writeText(shareUrl);
      toast.success(t('mySets.copied'));
    } catch { toast.error(t('mySets.copyFailed')); }
  };

  const toggleExpand = (id: string) => {
    setExpandedSet(expandedSet === id ? null : id);
  };

  if (sets.length === 0) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <div className="text-center">
          <ImageIcon className="w-16 h-16 mx-auto mb-4 text-gray-400" />
          <h2 className="text-xl font-semibold text-gray-700 mb-2">{t('mySets.none')}</h2>
          <p className="text-gray-500 mb-4">{t('mySets.noneHint')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto p-6 pb-24">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">{t('mySets.title')}</h2>

      <ImportSet />
      
      <div className="space-y-4">
        {sets.map((set) => (
          <motion.div
            key={set.id}
            initial={{ opacity: 1, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden"
          >
            <button
              type="button"
              aria-label={`${set.name}: ${t('mySets.cardsIn')}`}
              aria-expanded={expandedSet === set.id}
              aria-controls={`set-cards-${set.id}`}
              onClick={() => toggleExpand(set.id)}
              className="absolute inset-0 z-10 w-full min-h-11 cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600"
            />
            <div className="p-5">
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-lg text-gray-800 mb-1">{set.name}</h3>
                  <p className="text-gray-600 text-sm mb-2">{set.description}</p>
                  {set.visibility === 'public' && <p className="text-sm text-gray-700 mb-2">{t('catalog.public')}</p>}
                  <SetRules set={set} />
                  <div className="flex items-center gap-3 text-sm text-gray-600">
                    <span>{t('home.cards', { n: set.items.length })}</span>
                    {!!set.questions?.length && <span>{t('quiz.customCount', { n: set.questions.length })}</span>}
                    {set.isShared && (
                      <span className="flex items-center gap-1 text-blue-600">
                        <Share2 className="w-3 h-3" />
                        {t('mySets.shared')}
                      </span>
                    )}
                  </div>
                  {set.rating && (
                    <div className="mt-2">
                      <Rating value={set.rating} readonly size="sm" />
                    </div>
                  )}
                </div>
                <ChevronDown
                  aria-hidden="true"
                  className={`w-5 h-5 shrink-0 ml-3 text-gray-600 transition-transform ${expandedSet === set.id ? 'rotate-180' : ''}`}
                />
              </div>
              
              {onLearn && <Button className="relative z-20 w-full min-h-11 mt-3" onClick={() => onLearn(set)}>
                <Play className="w-4 h-4 shrink-0 mr-2" aria-hidden="true" />{t('tab.learn')}
              </Button>}
              <div className="flex gap-2 mt-3">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleShare(set);
                  }}
                  className="relative z-20 flex-1 min-h-11"
                >
                  <Share2 className="w-4 h-4 mr-2" />
                  {t('mySets.share')}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  aria-label={t('mySets.delete')}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(set.id, set.name);
                  }}
                  className="relative z-20 text-red-600 hover:bg-red-50 min-h-11 min-w-11"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {expandedSet === set.id && (
              <motion.div
                id={`set-cards-${set.id}`}
                initial={false}
                className="relative z-20 border-t border-gray-200 p-4 bg-gray-50"
              >
                <h4 className="font-medium text-gray-700 mb-3">{t('mySets.cardsIn')}</h4>
                <div className="grid grid-cols-2 gap-3">
                  {set.items.map((item) => (
                    <div key={item.id} className="bg-white rounded-lg p-2 border border-gray-200">
                      <div className="aspect-[4/3] rounded-lg overflow-hidden mb-2 bg-slate-100 dark:bg-slate-800">
                        <img
                          src={item.image}
                          alt={item.label}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <p className="text-sm text-center text-gray-700 font-medium truncate">
                        {item.label}
                      </p>
                    </div>
                  ))}
                </div>
                {set.questions?.map(question => (
                  <section key={question.id} className="mt-4 rounded-lg border border-gray-200 bg-white p-3">
                    <h5 className="mb-3 text-center font-medium text-gray-800 break-words">{question.prompt}</h5>
                    <ul className="grid grid-cols-2 gap-3">
                      {question.options.map(option => (
                        <li key={option.id} className={`min-w-0 overflow-hidden rounded-lg border-2 bg-gray-50 p-1 pb-2 ${option.id === question.correctId ? 'border-green-600 dark:border-green-400' : 'border-gray-200'}`}>
                          <img src={option.image} alt="" className="aspect-[4/3] w-full object-contain" />
                          <span className="block mt-2 text-center text-sm font-medium text-gray-700 break-words px-1">
                            {option.label}
                          </span>
                          {option.id === question.correctId && <span className="sr-only">{t('quiz.correctOption')}</span>}
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </motion.div>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
};
