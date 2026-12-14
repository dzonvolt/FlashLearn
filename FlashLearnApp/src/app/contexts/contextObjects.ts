import { createContext } from 'react';
import type { AuthContextType } from './AuthContext';
import type { SettingsContextType } from './SettingsContext';
import type { FlashcardContextType } from './FlashcardContext';

// Keep context identity independent of Fast Refresh component modules.
// Type-only imports above do not introduce runtime dependency cycles.
export const AuthContext = createContext<AuthContextType | undefined>(undefined);
export const SettingsContext = createContext<SettingsContextType | undefined>(undefined);
export const FlashcardContext = createContext<FlashcardContextType | undefined>(undefined);
