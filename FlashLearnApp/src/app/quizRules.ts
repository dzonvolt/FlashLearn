import type { FlashcardSet } from './contexts/FlashcardContext';

export const QUESTION_COUNT = 10;
export const MAX_QUESTIONS = 100;
export const validQuestionCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= MAX_QUESTIONS;

export const quizQuestions = (set: FlashcardSet) => {
  const ordinary = set.items.length >= 4 ? set.items.map(card => ({ card })) : [];
  const custom = (Array.isArray(set.questions) ? set.questions : [])
    .filter(question => question && typeof question.prompt === 'string' && question.prompt.trim() &&
      Array.isArray(question.options) && question.options.length >= 2 && question.options.length <= 4 &&
      question.options.every(option => option && typeof option.image === 'string') &&
      question.options.some(option => option.id === question.correctId))
    .map(question => ({ question }));
  const pool = [...ordinary, ...custom];
  const count = validQuestionCount(set.questionCount) ? set.questionCount : QUESTION_COUNT;
  if (!pool.length) return [];
  const deck: typeof pool = [];
  while (deck.length < count) {
    const round = shuffle(pool);
    if (!deck.length && custom.length && ordinary.length && count >= 2) {
      const firstCustom = round.findIndex(entry => 'question' in entry);
      const firstOrdinary = round.findIndex(entry => 'card' in entry);
      deck.push(...shuffle([round[firstCustom], round[firstOrdinary]]));
      deck.push(...round.filter((_, index) => index !== firstCustom && index !== firstOrdinary));
    } else deck.push(...round);
  }
  return deck.slice(0, count);
};

export function shuffle<T>(values: readonly T[]): T[] {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export const validSeconds = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 300;
export const validMistakeLimit = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= MAX_QUESTIONS;

export function preloadImages(urls: string[], signal: AbortSignal, onProgress?: (loaded: number) => void) {
  let loaded = 0;
  const counts = new Map<string, number>();
  for (const url of urls) counts.set(url, (counts.get(url) ?? 0) + 1);
  return Promise.all([...new Set(urls)].map(url => new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    const cleanup = () => {
      clearTimeout(timeout);
      signal.removeEventListener('abort', fail);
    };
    const fail = () => {
      cleanup();
      image.removeAttribute('src');
      reject(new Error('Image unavailable'));
    };
    const timeout = setTimeout(fail, 15000);
    signal.addEventListener('abort', fail, { once: true });
    if (signal.aborted) return fail();
    image.src = url;
    image.decode().then(() => { cleanup(); if (signal.aborted) return; loaded += counts.get(url) ?? 1; onProgress?.(loaded); resolve(image); }, fail);
  })));
}
