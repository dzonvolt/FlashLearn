import { errorMessage } from '../dataRepository';
import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { useBlocker, useBeforeUnload } from 'react-router';
import { useFlashcards, FlashcardSet, FlashcardItem } from '../contexts/FlashcardContext';
import { motion } from 'motion/react';
import { CheckCircle2, XCircle, Trophy, RefreshCw, Star, BookOpen } from 'lucide-react';
import { Button } from './ui/button';
import { Progress } from './ui/progress';
import { Rating } from './ui/rating';
import { useSettings } from '../contexts/SettingsContext';
import { toast } from 'sonner';
import { unlockQuizSound, playQuizSound } from '../quizSound';
import { usePageContext } from './Root';
import { MySets } from './MySets';
import { preloadImages, quizQuestions, shuffle, validMistakeLimit, validSeconds } from '../quizRules';

export const Home = () => {
  const { sets, addResult, updateSet } = useFlashcards();
  const { t, soundEnabled } = useSettings();
  // Keep only the id: a copied set object would go stale after updateSet() (e.g. a new rating)
  const [selectedSetId, setSelectedSetId] = useState<string | null>(null);
  const selectedSet = sets.find((s) => s.id === selectedSetId) ?? null;
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [score, setScore] = useState(0);
  const [result, setResult] = useState<{ total: number; failed: boolean; surrendered?: boolean } | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [options, setOptions] = useState<FlashcardItem[]>([]);
  const [correctItem, setCorrectItem] = useState<FlashcardItem | null>(null);
  const [rating, setRating] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [remaining, setRemaining] = useState(0);
  const [loadProgress, setLoadProgress] = useState({ loaded: 0, total: 0 });
  const [prompt, setPrompt] = useState('');
  const deck = useRef<ReturnType<typeof quizQuestions>>([]);
  const preload = useRef<AbortController | null>(null);
  const images = useRef<HTMLImageElement[]>([]);
  const advance = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const answered = useRef(false);
  const deadline = useRef(0);
  const active = loading || (!!selectedSet && !result);
  const setLocked = usePageContext().setLocked;
  const blocker = useBlocker(active);
  const seconds = validSeconds(selectedSet?.secondsPerAnswer) ? selectedSet.secondsPerAnswer : undefined;
  const limit = validMistakeLimit(selectedSet?.maxMistakes) ? selectedSet.maxMistakes : undefined;

  useLayoutEffect(() => {
    setLocked(active);
    return () => setLocked(false);
  }, [active, setLocked]);
  useEffect(() => {
    if (blocker.state === 'blocked') blocker.reset();
  }, [blocker]);
  useBeforeUnload(event => {
    if (active) {
      event.preventDefault();
      event.returnValue = '';
    }
  });
  useEffect(() => () => {
    preload.current?.abort();
    clearTimeout(advance.current);
    images.current = [];
  }, []);

  useLayoutEffect(() => {
    if (selectedSet && deck.current[currentQuestion]) {
      generateQuestion();
      answered.current = false;
      deadline.current = seconds ? performance.now() + seconds * 1000 : 0;
      setRemaining(seconds ?? 0);
    }
  }, [selectedSetId, currentQuestion]);

  const generateQuestion = () => {
    if (!selectedSet) return;
    const entry = deck.current[currentQuestion];
    if (!entry) return;

    if ('question' in entry) {
      const question = entry.question;
      setPrompt(question.prompt);
      setCorrectItem(question.options.find(option => option.id === question.correctId) ?? null);
      setOptions(shuffle(question.options));
      setSelectedAnswer(null);
      setIsCorrect(null);
      return;
    }
    setPrompt('');
    // Pick a random correct answer
    const correct = entry.card;
    setCorrectItem(correct);

    // Get 3 random wrong answers
    const wrongAnswers = shuffle(selectedSet.items.filter(item => item.id !== correct.id)).slice(0, 3);

    // Shuffle all options
    const allOptions = shuffle([correct, ...wrongAnswers]);
    setOptions(allOptions);
    setSelectedAnswer(null);
    setIsCorrect(null);
  };

  const handleSelectSet = async (set: FlashcardSet) => {
    const nextDeck = quizQuestions(set);
    if (!nextDeck.length) {
      toast.error(t('home.needFour'));
      return;
    }
    if (preload.current) return;
    if (soundEnabled) unlockQuizSound();
    const controller = new AbortController();
    preload.current = controller;
    setLoadError(false);
    const urls = [...set.items, ...[...new Set(nextDeck.flatMap(entry => 'question' in entry ? [entry.question] : []))].flatMap(question => question.options)].map(item => item.image);
    setLoadProgress({ loaded: 0, total: urls.length });
    setLoading(true);
    try {
      images.current = await preloadImages(urls, controller.signal, loaded => setLoadProgress({ loaded, total: urls.length }));
      if (controller.signal.aborted) return;
      deck.current = nextDeck;
      setSelectedSetId(set.id);
      setCurrentQuestion(0);
      setScore(0);
      setResult(null);
      setRating(0);
      setSelectedAnswer(null);
      setIsCorrect(null);
    } catch {
      if (!controller.signal.aborted) setLoadError(true);
      controller.abort();
    } finally {
      if (preload.current === controller) {
        preload.current = null;
        setLoading(false);
      }
    }
  };

  const handleAnswer = (itemId: string | null) => {
    if (answered.current || !correctItem || !selectedSet) return;
    answered.current = true;
    const expired = itemId === null || (!!seconds && performance.now() >= deadline.current);
    setSelectedAnswer(expired ? null : itemId);
    if (expired) setRemaining(0);
    const correct = !expired && itemId === correctItem.id;
    setIsCorrect(correct);
    if (soundEnabled) playQuizSound(expired ? 'timeout' : correct ? 'correct' : 'wrong');
    const nextScore = score + Number(correct);
    const total = currentQuestion + 1;
    const failed = limit !== undefined && total - nextScore > limit;
    setScore(nextScore);
    advance.current = setTimeout(() => {
      if (!failed && total < deck.current.length) {
        setCurrentQuestion(total);
      } else {
        void addResult({ setId: selectedSet.id, correct: nextScore, total, failed }).catch(error => toast.error(errorMessage(error, t)));
        setResult({ total, failed });
        if (soundEnabled) playQuizSound(failed ? 'defeat' : 'finish');
      }
    }, 800);
  };

  useEffect(() => {
    if (!seconds || !selectedSet || result || !correctItem || isCorrect !== null) return;
    const tick = () => {
      if (answered.current) return;
      const ms = deadline.current - performance.now();
      setRemaining(Math.max(0, Math.ceil(ms / 1000)));
      if (ms <= 0) handleAnswer(null);
    };
    const timer = setInterval(tick, 50);
    return () => clearInterval(timer);
  }, [seconds, selectedSet, result, correctItem, isCorrect, currentQuestion, score]);

  const leave = () => {
    const controller = preload.current;
    preload.current = null;
    controller?.abort();
    clearTimeout(advance.current);
    images.current = [];
    setLoading(false);
    setSelectedSetId(null);
    setResult(null);
    setCorrectItem(null);
    setOptions([]);
    setSelectedAnswer(null);
    setIsCorrect(null);
  };

  const surrender = () => {
    if (!selectedSet || result) return;
    clearTimeout(advance.current);
    const total = currentQuestion + Number(isCorrect !== null);
    void addResult({ setId: selectedSet.id, correct: score, total, failed: true }).catch(error => toast.error(errorMessage(error, t)));
    setResult({ total, failed: true, surrendered: true });
    if (soundEnabled) playQuizSound('defeat');
  };

  const handleRatingSubmit = async () => {
    if (rating < 1 || rating > 5 || !selectedSet) return;
    try { await updateSet(selectedSet.id, { rating }); toast.success(t('home.ratingThanks', { name: selectedSet.name })); }
    catch (error) { toast.error(errorMessage(error, t)); }
  };

  if (sets.length === 0) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <div className="text-center">
          <BookOpen className="w-16 h-16 mx-auto mb-4 text-gray-400" />
          <h2 className="text-xl font-semibold text-gray-700 mb-2">{t('home.noSets')}</h2>
          <p className="text-gray-500">{t('home.noSetsHint')}</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return <div className="mx-auto flex h-full max-w-md flex-col px-6 py-8">
      <div className="my-auto space-y-4 text-center">
        <span aria-hidden="true" className="mx-auto block size-10 rounded-full border-4 border-blue-200 border-t-blue-700 motion-safe:animate-spin" />
        <p className="font-medium text-gray-800">{t('quiz.loading')}</p>
        <Progress aria-label={t('quiz.loading')} value={loadProgress.total ? loadProgress.loaded / loadProgress.total * 100 : 0} />
        <p role="status" className="text-sm text-gray-700 tabular-nums">{t('quiz.loadProgress', loadProgress)}</p>
      </div>
      <Button variant="outline" className="mx-auto mt-6 min-h-11 w-full max-w-56" onClick={leave}>{t('quiz.cancelLoading')}</Button>
    </div>;
  }

  if (!selectedSet) {
    return <div className="h-full flex flex-col">
      {loadError && <p role="alert" className="m-4 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">{t('quiz.imageError')}</p>}
      <div className="min-h-0 flex-1"><MySets onLearn={handleSelectSet} /></div>
    </div>;
  }

  if (result) {
    const percentage = result.total ? Math.round((score / result.total) * 100) : 0;
    
    return (
      <>
        <div className="h-full overflow-auto flex items-center justify-center p-6">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-2xl p-8 shadow-xl text-center max-w-md w-full"
          >
            <Trophy className="w-20 h-20 mx-auto mb-4 text-yellow-500" />
            <h2 className="text-3xl font-bold text-gray-800 mb-2">{t(result.surrendered ? 'quiz.surrendered' : result.failed ? 'quiz.failed' : 'home.complete')}</h2>
            <div className="text-6xl font-bold text-blue-600 my-6">{percentage}%</div>
            <p className="text-xl text-gray-700 mb-6">
              {t('home.youGot')} <span className="font-bold text-green-600">{score}</span> {t('home.outOf')} <span className="font-bold">{result.total}</span> {t('home.correctPost')}
            </p>
            
            {/* Rating Section */}
            {!result.surrendered && !selectedSet.rating && (
              <div className="mb-6 p-4 bg-gray-50 rounded-xl">
                <p className="text-sm text-gray-700 mb-3 font-medium">
                  {t('home.rateQ')}
                </p>
                <div className="flex justify-center mb-4">
                  <Rating value={rating} onChange={setRating} size="lg" />
                </div>
                {rating > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <Button
                      onClick={handleRatingSubmit}
                      size="sm"
                      className="w-full"
                    >
                      <Star className="w-4 h-4 mr-2" />
                      {t('home.submitRating')}
                    </Button>
                  </motion.div>
                )}
              </div>
            )}
            
            {selectedSet?.rating && (
              <div className="mb-6 p-4 bg-blue-50 rounded-xl">
                <p className="text-sm text-gray-700 mb-2">{t('home.yourRating')}</p>
                <div className="flex justify-center">
                  <Rating value={selectedSet.rating} readonly size="md" />
                </div>
              </div>
            )}
            
            <div className="flex flex-wrap gap-3">
              <Button onClick={() => { leave(); void handleSelectSet(selectedSet); }} className="flex-1 min-h-11" variant="outline">
                <RefreshCw className="w-4 h-4 mr-2" />
                {t('home.tryAgain')}
              </Button>
              <Button onClick={leave} className="flex-1 min-h-11">
                {t('home.another')}
              </Button>
            </div>
          </motion.div>
        </div>
      </>
    );
  }

  return (
    <div className="h-[calc(100dvh-4rem)] max-h-[calc(100dvh-4rem)] w-full max-w-5xl mx-auto flex flex-col p-6 overflow-hidden box-border">
      
      {/* Header */}
      <div className="relative flex items-center justify-center min-h-11 mb-4 w-full flex-shrink-0">
        <h2 className="min-w-0 break-words font-semibold text-gray-800 text-center px-24">
          {selectedSet.name}
        </h2>
        <Button variant="outline" className="absolute right-0 min-h-11" onClick={surrender}>
          {t('quiz.surrender')}
        </Button>
      </div>

      {/* Progress */}
      <div className="mb-6 flex-shrink-0">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-600">
            {t('home.question', { n: currentQuestion + 1, total: deck.current.length })}
          </span>
          <span className="text-sm font-medium text-blue-600">
            {t('home.score', { a: score, b: currentQuestion + 1 })}
          </span>
        </div>
        <Progress value={(currentQuestion + 1) / deck.current.length * 100} className="h-2" />
        {limit !== undefined && <p className="mt-2 text-sm text-gray-700">{t('quiz.mistakes', { n: currentQuestion + Number(isCorrect !== null) - score, max: limit })}</p>}
      </div>

      {/* Question */}
      <div className="bg-white rounded-2xl p-6 shadow-lg mb-6 flex-shrink-0">
        {seconds && <div className={`mb-4 rounded-lg p-3 ${remaining <= 3 ? 'bg-red-100 text-red-900' : 'bg-blue-50 text-gray-800'}`}>
          <p role="timer" className="mb-2 font-bold tabular-nums">{t('quiz.timeLeft', { n: remaining })}</p>
          <Progress aria-label={t('quiz.seconds')} value={remaining / seconds * 100} className={`h-2 motion-reduce:[&>div]:transition-none ${remaining <= 3 ? '[&>div]:bg-red-700' : ''}`} />
          {remaining === 0 && isCorrect === false && selectedAnswer === null && <p role="status" className="mt-2 text-sm">{t('quiz.timeout')}</p>}
        </div>}
        <h3 className="text-center text-xl font-semibold text-gray-800">
          {prompt || <>{t('home.whichPre')} <span className="text-blue-600">{correctItem?.label}</span>{t('home.whichPost')}</>}
        </h3>
      </div>

      {/* Options */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 flex-1 min-h-0 mb-2">
        {options.map((item) => {
          const isSelected = selectedAnswer === item.id;
          const isCorrectAnswer = item.id === correctItem?.id;
          const showFeedback = isCorrect !== null;

          let borderColor = 'border-gray-300';
          let bgColor = 'bg-white';
          
          if (showFeedback) {
            if (isCorrectAnswer) {
              borderColor = 'border-green-500';
              bgColor = 'bg-green-50';
            } else if (isSelected && !isCorrect) {
              borderColor = 'border-red-500';
              bgColor = 'bg-red-50';
            }
          }

          return (
            <motion.button
              key={item.id}
              whileTap={{ scale: showFeedback ? 1 : 0.95 }}
              onClick={() => handleAnswer(item.id)}
              disabled={showFeedback}
              data-quiz-feedback
              className={`
                relative rounded-xl border-2 ${borderColor} ${bgColor}
                overflow-hidden shadow-md transition-all focus-visible:ring-2 focus-visible:ring-blue-600
                ${selectedAnswer === null ? 'active:shadow-lg' : ''}
                h-full w-full
              `}
            >
              <div className="absolute inset-0 overflow-hidden rounded-lg">
                <img
                  src={item.image}
                  alt=""
                  className="absolute inset-0 w-full h-full object-cover scale-150 blur-2xl opacity-60 pointer-events-none z-0"
                />
                
                <img
                  src={item.image}
                  alt={item.label}
                  className="absolute inset-0 size-full object-contain drop-shadow-md z-10"
                  onError={() => { leave(); setLoadError(true); }}
                />
                
                {showFeedback && isCorrectAnswer && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute inset-0 bg-green-500/20 flex items-center justify-center z-20"
                  >
                    <CheckCircle2 className="w-12 h-12 text-green-600 drop-shadow-lg" />
                  </motion.div>
                )}
                {showFeedback && isSelected && !isCorrect && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute inset-0 bg-red-500/20 flex items-center justify-center z-20"
                  >
                    <XCircle className="w-12 h-12 text-red-600 drop-shadow-lg" />
                  </motion.div>
                )}
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};
