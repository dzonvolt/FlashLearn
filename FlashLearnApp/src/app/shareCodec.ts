import { validSeconds, validMistakeLimit } from './quizRules';

export interface SharedSetData {
  name: string;
  description: string;
  items: { id: string; image: string; label: string }[];
  secondsPerAnswer?: number;
  maxMistakes?: number;
}

const isHttpUrl = (value: unknown) => {
  if (typeof value !== 'string') return false;
  try {
    const { protocol } = new URL(value);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
};

// Returns null when the payload is malformed.
export const decodeShareData = (raw: string): SharedSetData | null => {
  try {
    // '+' in an unescaped query string is read back as a space
    const binary = atob(raw.replace(/ /g, '+'));
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const data = JSON.parse(new TextDecoder().decode(bytes));

    if (typeof data?.name !== 'string' || !data.name.trim()) return null;
    if (!Array.isArray(data.items) || data.items.length === 0 || data.items.length > 200) return null;

    const items = data.items.map((item: any, i: number) => ({
      id: typeof item?.id === 'string' ? item.id : String(i + 1),
      label: typeof item?.label === 'string' ? item.label.trim() : '',
      image: item?.image,
    }));
    if (items.some((item: any) => !item.label || !isHttpUrl(item.image))) return null;

    return {
      name: data.name.trim().slice(0, 50),
      description: typeof data.description === 'string' ? data.description.trim().slice(0, 200) : '',
      items,
      secondsPerAnswer: validSeconds(data.secondsPerAnswer) ? data.secondsPerAnswer : undefined,
      maxMistakes: validMistakeLimit(data.maxMistakes) ? data.maxMistakes : undefined,
    };
  } catch {
    return null;
  }
};

export const isValidHttpUrl = isHttpUrl;
