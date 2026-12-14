import React, { useContext, useState, useEffect, useCallback } from "react"
import { dataRepository } from "../dataRepository"
import { FlashcardContext } from "./contextObjects"

export interface FlashcardItem {
  id: string
  image: string
  imageFileId?: string
  label: string
}

export interface CustomQuestion {
  id: string
  prompt: string
  options: FlashcardItem[]
  correctId: string
}

export interface FlashcardSet {
  id: string
  name: string
  description: string
  items: FlashcardItem[]
  createdAt: string
  isShared: boolean
  rating?: number
  questions?: CustomQuestion[]
  questionCount?: number
  secondsPerAnswer?: number
  maxMistakes?: number
  visibility?: 'private' | 'public'
  shareKey?: string
}

export interface QuizResult {
  setId: string
  setName?: string
  correct: number
  total: number
  date: string
  failed?: boolean
}

export interface FlashcardContextType {
  refreshSets: () => Promise<void>
  refreshResults: () => Promise<void>
  sets: FlashcardSet[]
  results: QuizResult[]
  addSet: (set: Omit<FlashcardSet, "id" | "createdAt">) => Promise<void>
  updateSet: (id: string, set: Partial<FlashcardSet>) => Promise<void>
  deleteSet: (id: string) => Promise<void>
  addResult: (result: Omit<QuizResult, "date">) => Promise<void>
  getSetById: (id: string) => FlashcardSet | undefined
  getResultsBySetId: (setId: string) => QuizResult[]

}

export const useFlashcards = () => {
  const context = useContext(FlashcardContext)
  if (!context) {
    throw new Error("useFlashcards must be used within FlashcardProvider")
  }
  return context
}

export function FlashcardProvider({ children }: { children: React.ReactNode }) {
  const [sets, setSets] = useState<FlashcardSet[]>([]);
  const [results, setResults] = useState<QuizResult[]>([]);
  const refreshSets = useCallback(async () => setSets(await dataRepository.getSets()), []);
  const refreshResults = useCallback(async () => setResults(await dataRepository.getResults()), []);
  return <FlashcardContext.Provider value={{ sets, results, refreshSets, refreshResults,
    addSet: dataRepository.createSet,
    deleteSet: dataRepository.deleteSet,
    addResult: dataRepository.submitResult,
    updateSet: async (id, update) => {
      if (update.rating === undefined) return;
      await dataRepository.rateSet(id, update.rating);
      setSets(current => current.map(set => set.id === id ? { ...set, rating: update.rating } : set));
    },
    getSetById: id => sets.find(set => set.id === id),
    getResultsBySetId: id => results.filter(result => result.setId === id),
  }}>{children}</FlashcardContext.Provider>;
}
