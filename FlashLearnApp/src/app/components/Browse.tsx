import { errorMessage } from '../dataRepository';
import { useState, useMemo } from 'react';
import { usePageContext } from './Root';
import { motion } from 'motion/react';
import { Search, Download, CheckCircle, User, Calendar, ArrowUpDown, Filter } from 'lucide-react';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { Rating } from './ui/rating';
import { dataRepository, type CatalogSet } from '../dataRepository';
import { SetRules } from './SetRules';
import { toast } from 'sonner';
import { useSettings } from '../contexts/SettingsContext';

type SortOption = 'newest' | 'rating' | 'questions';
type SavedFilter = 'all' | 'unsaved' | 'saved';

export const Browse = () => {
  const { t, language } = useSettings();
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [savedFilter, setSavedFilter] = useState<SavedFilter>('all');
  const { catalog } = usePageContext();
  const [saving, setSaving] = useState<string | null>(null);

  const filteredAndSortedSets = useMemo(() => {
    const query = searchQuery.toLowerCase();

    const filtered = catalog.filter(set => {
      if (savedFilter === 'saved' && !set.saved) return false;
      if (savedFilter === 'unsaved' && set.saved) return false;
      return `${set.name} ${set.description}`.toLowerCase().includes(query);
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'rating') {
        return (b.rating ?? -1) - (a.rating ?? -1);
      }
      if (sortBy === 'questions') {
        return (b.questions?.length ?? 0) - (a.questions?.length ?? 0);
      }
      const dateA = a.createdAt ? Date.parse(a.createdAt) : 0;
      const dateB = b.createdAt ? Date.parse(b.createdAt) : 0;
      return (Number.isNaN(dateB) ? 0 : dateB) - (Number.isNaN(dateA) ? 0 : dateA);
    });
  }, [catalog, searchQuery, sortBy, savedFilter]);

  const isSetDownloaded = (set: CatalogSet) => set.saved;
  const handleDownload = async (set: CatalogSet) => {
    if (saving || isSetDownloaded(set)) return;
    setSaving(set.id);
    try { await dataRepository.saveSet(set.id); toast.success(t('browse.added', { name: set.name })); }
    catch (error) { toast.error(errorMessage(error, t)); }
    finally { setSaving(null); }
  };

  return (
    <div className="h-full overflow-auto p-6 pb-24">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">{t('browse.title')}</h2>

      {/* Search, Filter & Sort */}
      <div className="mb-6 flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
          <Input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('browse.search')}
            maxLength={60}
            aria-label={t('browse.search')}
            className="pl-10 min-h-11 border-gray-200"
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-3 shrink-0">
          {/* Фильтр по сохранению */}
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
            <select
              value={savedFilter}
              onChange={(e) => setSavedFilter(e.target.value as SavedFilter)}
              aria-label={t('browse.filterSavedLabel', { defaultValue: 'Статус сохранения' })}
              className="w-full min-h-11 pl-9 pr-8 rounded-md border border-input bg-white text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="all">{t('browse.filterAll', { defaultValue: 'Все наборы' })}</option>
              <option value="unsaved">{t('browse.filterUnsaved', { defaultValue: 'Не сохранённые' })}</option>
              <option value="saved">{t('browse.filterSaved', { defaultValue: 'Сохранённые' })}</option>
            </select>
          </div>

          {/* Сортировка */}
          <div className="relative">
            <ArrowUpDown className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label={t('browse.sortLabel', { defaultValue: 'Сортировка' })}
              className="w-full min-h-11 pl-9 pr-8 rounded-md border border-input bg-white text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="newest">{t('browse.sortNewest', { defaultValue: 'Сначала новые' })}</option>
              <option value="rating">{t('browse.sortRating', { defaultValue: 'По рейтингу' })}</option>
              <option value="questions">{t('browse.sortQuestions', { defaultValue: 'По количеству вопросов' })}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Public Sets */}
      <div className="space-y-4">
        {filteredAndSortedSets.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">{t('browse.none')}</p>
          </div>
        ) : (
          filteredAndSortedSets.map((set) => (
            <motion.div
              key={set.id}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-xl shadow-md border border-gray-200 p-5"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <h3 className="font-semibold text-lg text-gray-800 mb-1">{set.name}</h3>
                  <p className="text-gray-600 text-sm mb-3">{set.description}</p>
                  
                  {(set.author || (set.createdAt && !Number.isNaN(Date.parse(set.createdAt)))) && (
                    <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 mb-3">
                      {set.author && (
                        <div className="flex items-center gap-1.5" title={t('catalog.author', { name: set.author })}>
                          <User className="w-4 h-4 text-gray-400 shrink-0" />
                          <span className="break-words">{set.author}</span>
                        </div>
                      )}
                      
                      {set.createdAt && !Number.isNaN(Date.parse(set.createdAt)) && (
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-4 h-4 text-gray-400 shrink-0" />
                          <time dateTime={set.createdAt}>
                            {new Date(set.createdAt).toLocaleDateString(language, { dateStyle: 'medium' })}
                          </time>
                        </div>
                      )}
                    </div>
                  )}
                  <SetRules set={set} />
                  
                  <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
                    <span>{t('home.cards', { n: set.items.length })}</span>
                    {!!set.questions?.length && <span>{t('quiz.customCount', { n: set.questions.length })}</span>}
                    {set.rating !== undefined && <div className="flex items-center gap-1">
                      <Rating value={Math.round(set.rating)} readonly size="sm" />
                      <span className="text-xs ml-1">({set.rating.toFixed(1)})</span>
                    </div>}
                  </div>
                </div>
              </div>

              <Button
                onClick={() => handleDownload(set)}
                className="w-full min-h-11"
                variant={isSetDownloaded(set) ? "secondary" : "outline"}
                disabled={saving !== null || isSetDownloaded(set)}
              >
                {isSetDownloaded(set) ? (
                  <>
                    <CheckCircle className="w-4 h-4 mr-2" />
                    {t('browse.already')}
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4 mr-2" />
                    {t('browse.add')}
                  </>
                )}
              </Button>
            </motion.div>
          ))
        )}
      </div>

      {/* Info Box */}
      <div className="mt-8 bg-blue-50 border border-blue-200 rounded-xl p-5">
        <h3 className="font-semibold text-blue-900 mb-2">{t('browse.infoTitle')}</h3>
        <p className="text-blue-800 text-sm">
          {t('catalog.privacy')}
        </p>
      </div>
    </div>
  );
};
