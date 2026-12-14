import { Trophy, Target, Users } from 'lucide-react';
import { usePageContext } from './Root';
import { useAuth } from '../contexts/AuthContext';
import { useSettings } from '../contexts/SettingsContext';

export function Leaderboard() {
  const { t } = useSettings();
  const { user } = useAuth();
  const { leaderboard: data } = usePageContext();
  if (!data) return null;
  const { entries } = data;
  const participants = entries.filter(entry => entry.quizzes > 0);
  const answers = data.correct;

  return (
    <div className="mx-auto max-w-3xl p-4 md:p-6 pb-12 space-y-6">
      <section className="rounded-2xl bg-white border border-gray-200 p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-3">
          <div className="rounded-xl bg-amber-100 p-3"><Trophy className="w-7 h-7 shrink-0 text-amber-800" aria-hidden="true" /></div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">{t('leaderboard.eyebrow')}</p>
            <h2 className="text-2xl font-bold text-gray-800">{t('leaderboard.title')}</h2>
          </div>
        </div>
        <p className="text-sm text-gray-600">{t('leaderboard.description')}</p>
        <div className="grid grid-cols-2 gap-3 mt-5">
          {[{ icon: Users, value: data.participants, label: t('leaderboard.participants') },
            { icon: Target, value: answers, label: t('leaderboard.correctAnswers') }].map(stat => (
            <div key={stat.label} className="rounded-xl bg-blue-50 p-4 min-w-0">
              <stat.icon className="w-5 h-5 shrink-0 text-blue-700 mb-2" aria-hidden="true" />
              <p className="text-2xl font-bold text-gray-800">{stat.value}</p>
              <p className="text-sm text-gray-600">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        <div className="p-5 border-b border-gray-200">
          <h3 className="font-semibold text-gray-800">{t('leaderboard.rankingTitle')}</h3>
          <p className="text-sm text-gray-600 mt-1">{t('leaderboard.rankingHint')}</p>
        </div>
        <ol className="divide-y divide-gray-200">
          {entries.map(entry => (
            <li key={entry.username} className={`flex items-center gap-3 p-4 ${entry.username === user?.username ? 'bg-blue-50' : ''}`}>
              <span className="w-8 shrink-0 text-center text-lg font-bold text-blue-700">
                {entry.quizzes ? participants.findIndex(item => item.correct === entry.correct && item.accuracy === entry.accuracy) + 1 : '—'}
              </span>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-800 break-words">{entry.username}
                  {entry.username === user?.username && <span className="ml-2 text-xs font-medium text-blue-700">{t('leaderboard.you')}</span>}
                </p>
                <p className="text-sm text-gray-600">{t('leaderboard.summary', {
                  quizzes: entry.quizzes,
                  accuracy: entry.total ? `${entry.accuracy}%` : '—',
                })}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-bold text-gray-800">{entry.correct}</p>
                <p className="text-xs text-gray-600">{t('leaderboard.correct')}</p>
              </div>
            </li>
          ))}
        </ol>
        {!participants.length && <p className="p-5 text-sm text-gray-600">{t('leaderboard.empty')}</p>}
      </section>
    </div>
  );
}
