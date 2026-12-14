import { useFlashcards } from '../contexts/FlashcardContext';
import { motion } from 'motion/react';
import { BarChart3, TrendingUp, Award, Target } from 'lucide-react';
import { Progress } from './ui/progress';
import { useSettings } from '../contexts/SettingsContext';

export const Statistics = () => {
  const { results } = useFlashcards();
  const { t } = useSettings();

  // Calculate overall statistics
  const totalQuizzes = results.length;
  const totalCorrect = results.reduce((sum, result) => sum + result.correct, 0);
  const totalQuestions = results.reduce((sum, result) => sum + result.total, 0);
  const overallAccuracy = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;

  // Calculate per-set statistics
  const grouped = new Map<string, typeof results>();
  for (const result of results) {
    const group = grouped.get(result.setId);
    if (group) group.push(result);
    else grouped.set(result.setId, [result]);
  }
  const setStats = [...grouped].map(([id, setResults]) => {
    const setCorrect = setResults.reduce((sum, result) => sum + result.correct, 0);
    const setTotal = setResults.reduce((sum, result) => sum + result.total, 0);
    const accuracy = setTotal > 0 ? Math.round((setCorrect / setTotal) * 100) : 0;
    
    return {
      id,
      name: setResults.find(result => result.setName?.trim())?.setName ?? t('stats.setId', { id }),
      quizzesTaken: setResults.length,
      accuracy,
      totalCorrect: setCorrect,
      totalQuestions: setTotal,
    };
  }).filter(stat => stat.quizzesTaken > 0);

  if (results.length === 0) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <div className="text-center">
          <BarChart3 className="w-16 h-16 mx-auto mb-4 text-gray-400" />
          <h2 className="text-xl font-semibold text-gray-700 mb-2">{t('stats.none')}</h2>
          <p className="text-gray-500">{t('stats.noneHint')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto p-6 pb-24">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">{t('stats.title')}</h2>

      {/* Overall Stats Cards */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-5 text-white shadow-lg"
        >
          <div className="flex items-center justify-between mb-2">
            <Target className="w-8 h-8 opacity-80" />
          </div>
          <div className="text-3xl font-bold mb-1">{overallAccuracy}%</div>
          <div className="text-blue-100 text-sm">{t('stats.accuracy')}</div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-5 text-white shadow-lg"
        >
          <div className="flex items-center justify-between mb-2">
            <Award className="w-8 h-8 opacity-80" />
          </div>
          <div className="text-3xl font-bold mb-1">{totalQuizzes}</div>
          <div className="text-purple-100 text-sm">{t('stats.quizzes')}</div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-5 text-white shadow-lg"
        >
          <div className="flex items-center justify-between mb-2">
            <TrendingUp className="w-8 h-8 opacity-80" />
          </div>
          <div className="text-3xl font-bold mb-1">{totalCorrect}</div>
          <div className="text-green-100 text-sm">{t('stats.correct')}</div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
          className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-5 text-white shadow-lg"
        >
          <div className="flex items-center justify-between mb-2">
            <BarChart3 className="w-8 h-8 opacity-80" />
          </div>
          <div className="text-3xl font-bold mb-1">{totalQuestions}</div>
          <div className="text-orange-100 text-sm">{t('stats.total')}</div>
        </motion.div>
      </div>

      {/* Per-Set Statistics */}
      <div className="mt-8">
        <h3 className="text-xl font-bold text-gray-800 mb-4">{t('stats.bySet')}</h3>
        <div className="space-y-4">
          {setStats.length === 0 ? (
            <p className="text-gray-500 text-center py-8">{t('stats.noSetData')}</p>
          ) : (
            setStats.map((stat) => (
              <motion.div
                key={stat.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white rounded-xl shadow-md border border-gray-200 p-5"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <h4 className="font-semibold text-lg text-gray-800 mb-1">{stat.name}</h4>
                    <p className="text-sm text-gray-600 mb-3">
                      {t('stats.quizzesDone', { n: stat.quizzesTaken })}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className={`text-2xl font-bold ${
                      stat.accuracy >= 80 ? 'text-green-600' :
                      stat.accuracy >= 60 ? 'text-yellow-600' :
                      'text-orange-600'
                    }`}>
                      {stat.accuracy}%
                    </div>
                    <div className="text-xs text-gray-500">{t('stats.accuracySmall')}</div>
                  </div>
                </div>

                <Progress value={stat.accuracy} className="h-2 mb-2" />
                
                <div className="flex items-center justify-between text-sm text-gray-600">
                  <span>{t('stats.correctN', { n: stat.totalCorrect })}</span>
                  <span>{t('stats.totalN', { n: stat.totalQuestions })}</span>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>

      {/* Achievement Section */}
      {overallAccuracy >= 80 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-8 bg-gradient-to-r from-yellow-400 to-orange-400 rounded-xl p-6 text-center shadow-lg"
        >
          <Award className="w-12 h-12 mx-auto mb-3 text-white" />
          <h3 className="text-xl font-bold text-white mb-2">{t('stats.excellent')}</h3>
          <p className="text-white/90">
            {t('stats.excellentBody')}
          </p>
        </motion.div>
      )}
    </div>
  );
};
