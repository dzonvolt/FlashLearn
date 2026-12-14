import { API_BASE_URL, REQUEST_TIMEOUT_MS, UPLOAD_TIMEOUT_MS } from './apiConfig';
import { accountKey, readStored, readText, saveStored, removeStored } from './accountStorage';
import { resolveLanguage, type Lang, type TKey } from './i18n';
import type { FlashcardItem, FlashcardSet, CustomQuestion, QuizResult } from './contexts/FlashcardContext';

const tokenKey = 'flashlearn_token';
export const sessionExpired = 'flashlearn-session-expired';
const changed = 'flashlearn-server-data';
export class ApiError extends Error {
  constructor(public status: number, public detail?: string) { super(detail || `HTTP ${status}`); }
}
type Translate = (key: TKey) => string;
export const errorMessage = (error: unknown, t: Translate, fallback: TKey = 'api.error') => {
  if (error instanceof ApiError) {
    if (error.status === 408) return t('api.connectionError');
    if (error.status >= 500) return t('api.serverError');
    return error.detail || t(fallback);
  }
  if (error instanceof TypeError || (error instanceof DOMException && error.name === 'NetworkError')) {
    return t('api.connectionError');
  }
  return t(fallback);
};
function errorDetail(body: string) {
  try {
    const parsed = JSON.parse(body);
    const detail = parsed.detail ?? parsed;
    if (typeof detail === 'string' && detail.trim()) return detail;
    const errors = Array.isArray(detail) ? detail : [detail];
    return errors.map(item => typeof item === 'string' ? item : typeof item?.msg === 'string' ? item.msg : '').filter(Boolean).join(' · ');
  } catch { return undefined; }
}
const pending = new Map<string, Promise<unknown>>();
type WireItem = Omit<FlashcardItem, 'image' | 'imageFileId'> & { imageFileId: string };
type WireSet = Omit<FlashcardSet, 'id' | 'items' | 'questions'> & {
  id: number; public: boolean; ownerId: string; shareKey?: string | null;
  items?: WireItem[]; questions?: (Omit<CustomQuestion, 'options'> & { options: WireItem[] })[];
};
type CatalogFlashcardSet = WireSet & { saved: boolean };
export type CatalogSet = FlashcardSet & { author?: string; saved: boolean };
type ServerStats = { userId: string; totalTests: number; totalQuestions: number; totalCorrect: number; totalAccuracy: number };
const token = () => readStored<string | null>(tokenKey, null);
async function fetchRequest<T>(path: string, init: RequestInit = {}, authenticated = true): Promise<T> {
  const current = authenticated ? token() : null;
  const headers = new Headers(init.headers);
  if (current) headers.set('Authorization', `Bearer ${current}`);
  if (typeof init.body === 'string') headers.set('Content-Type', 'application/json');
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (init.signal?.aborted) abort();
  init.signal?.addEventListener('abort', abort, { once: true });
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; abort(); }, init.body instanceof FormData ? UPLOAD_TIMEOUT_MS : REQUEST_TIMEOUT_MS);
  try {
  const response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers, signal: controller.signal });
  const text = await response.text();
  if (!response.ok) {
    if (response.status === 401 && current && current === token()) {
      removeStored(tokenKey);
      window.dispatchEvent(new Event(sessionExpired));
    }
    throw new ApiError(response.status, errorDetail(text));
  }
  return (text ? JSON.parse(text) : undefined) as T;
  } catch (error) {
    if (timedOut) throw new ApiError(408);
    throw error;
  } finally {
    clearTimeout(timer);
    init.signal?.removeEventListener('abort', abort);
  }
}
function request<T>(path: string, init: RequestInit = {}, authenticated = true): Promise<T> {
  if (init.method && init.method !== 'GET') return fetchRequest<T>(path, init, authenticated);
  const key = JSON.stringify([authenticated ? token() : null, path]);
  const existing = pending.get(key);
  if (existing) return existing as Promise<T>;
  const call = fetchRequest<T>(path, { ...init, signal: undefined }, authenticated).finally(() => {
    if (pending.get(key) === call) pending.delete(key);
  });
  pending.set(key, call);
  return call;
}
const mutation = async (path: string, method = 'POST', body?: unknown) => {
  await request(path, { method, body: body === undefined ? undefined : JSON.stringify(body) });
  pending.clear();
  window.dispatchEvent(new CustomEvent(changed, { detail: path }));
};
const fileUrl = (id: string) => `${API_BASE_URL}/files/file/${encodeURIComponent(id)}`;
const image = (item: WireItem): FlashcardItem => ({ ...item, image: fileUrl(item.imageFileId) });
const normalize = (set: WireSet): FlashcardSet & { author: string } => ({ ...set, id: String(set.id), isShared: !!set.shareKey,
  author: set.ownerId, visibility: set.public ? 'public' : 'private', shareKey: set.shareKey ?? undefined,
  rating: set.rating ?? undefined, secondsPerAnswer: set.secondsPerAnswer ?? undefined, maxMistakes: set.maxMistakes ?? undefined,
  items: (set.items ?? []).map(image), questions: (set.questions ?? []).map(q => ({ ...q, options: q.options.map(image) })) });
const wireItem = ({ id, label, imageFileId }: FlashcardItem) => {
  if (!imageFileId) throw new Error('Missing image file ID');
  return { id, label, imageFileId };
};
const settingsKey = (username: string | undefined, field: string) => username ? accountKey(username, field) : `flashcard_guest_${field}`;

export const dataRepository = {
  hasToken: () => !!token(),
  async login(id: string, password: string) {
    const { token: value } = await request<{ token: string }>('/auth/login', { method: 'POST', body: JSON.stringify({ id, password }) }, false);
    if (!value) throw new Error('Missing session token');
    saveStored(tokenKey, value);
  },
  me: (signal?: AbortSignal) => request<{ id: string; createdAt: string }>('/user/me', { signal }),
  logout: () => removeStored(tokenKey),
  isFirstTime: () => readStored<boolean>('flashcard_first_time', true) !== false,
  completeWelcome: () => saveStored('flashcard_first_time', false),
  getSets: async () => (await request<WireSet[]>('/user/sets')).map(normalize),
  getCatalog: async () => (await request<CatalogFlashcardSet[]>('/catalog/sets')).map(set => ({ ...normalize(set), saved: set.saved === true })),
  getResults: async () => (await request<{ history: (Omit<QuizResult, 'setId'> & { setId: number; flashcardSet?: { name: string } | null })[] }>('/user/stats')).history.map(({ flashcardSet, ...r }) => ({ ...r, setId: String(r.setId), setName: flashcardSet?.name })),
  createSet: (set: Omit<FlashcardSet, 'id' | 'createdAt'>) => mutation('/catalog/create', 'POST', {
    name: set.name, description: set.description, public: set.visibility === 'public', items: set.items.map(wireItem),
    questions: set.questions?.map(q => ({ ...q, options: q.options.map(wireItem) })), questionCount: set.questionCount,
    secondsPerAnswer: set.secondsPerAnswer ?? null, maxMistakes: set.maxMistakes ?? null,
  }),
  saveSet: (id: string, key?: string | null) => mutation(`/catalog/save/${encodeURIComponent(id)}${key ? `?${new URLSearchParams({ key })}` : ''}`),
  deleteSet: (id: string) => mutation(`/catalog/delete/${encodeURIComponent(id)}`, 'DELETE'),
  rateSet: (id: string, score: number) => mutation(`/catalog/rate/${encodeURIComponent(id)}?${new URLSearchParams({ score: String(score) })}`),
  submitResult: ({ setId, correct, total }: Omit<QuizResult, 'date'>) => mutation('/user/result', 'POST', { setId: Number(setId), correct, total }),
  async upload(file: File) {
    const body = new FormData(); body.append('file', file);
    const { id } = await request<{ id?: string }>('/files/upload', { method: 'POST', body });
    if (!id) throw new Error('Missing uploaded file ID');
    return { imageFileId: id, image: fileUrl(id) };
  },
  createShareLink(set: FlashcardSet) {
    const url = new URL('/', window.location.origin); url.searchParams.set('set', set.id);
    if (set.visibility !== 'public') {
      if (!set.shareKey) throw new Error('No share key');
      url.searchParams.set('key', set.shareKey);
    }
    return url.toString();
  },
  getLeaderboard: async () => {
    const data = await request<{ topUsers: ServerStats[]; totalUsersWithStats: number; totalCorrectAnswers: number }>('/leaderboard/');
    return { participants: data.totalUsersWithStats, correct: data.totalCorrectAnswers, entries: data.topUsers.map(r => ({ username: r.userId, quizzes: r.totalTests, total: r.totalQuestions, correct: r.totalCorrect, accuracy: r.totalAccuracy })) };
  },
  subscribe(listener: (path: string) => void) {
    const handler = (event: Event) => listener((event as CustomEvent<string>).detail);
    window.addEventListener(changed, handler);
    return () => window.removeEventListener(changed, handler);
  },
  getSettings(username?: string) {
    return { soundEnabled: readStored<boolean>(settingsKey(username, 'sound'), true), darkMode: readStored<boolean>(settingsKey(username, 'dark_mode'), false), language: resolveLanguage(readText(settingsKey(username, 'language'))?.replace(/"/g, '')) };
  },
  saveSettings(username: string | undefined, settings: { soundEnabled: boolean; darkMode: boolean; language: Lang }) {
    saveStored(settingsKey(username, 'sound'), settings.soundEnabled);
    saveStored(settingsKey(username, 'dark_mode'), settings.darkMode);
    saveStored(settingsKey(username, 'language'), settings.language);
  },
};
