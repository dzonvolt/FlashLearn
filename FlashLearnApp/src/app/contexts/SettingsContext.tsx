import React, {
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react"
import { Lang, TKey, TParams, translate } from "../i18n"
import { useAuth } from "./AuthContext"
import { dataRepository } from "../dataRepository"
import { SettingsContext } from "./contextObjects"
import { unlockQuizSound, playQuizSound } from "../quizSound"

export interface SettingsContextType {
  soundEnabled: boolean
  setSoundEnabled: (value: boolean) => void
  darkMode: boolean
  setDarkMode: (value: boolean) => void
  language: Lang
  setLanguage: (value: Lang) => void
  t: (key: TKey, params?: TParams) => string
}

export const useSettings = () => {
  const context = useContext(SettingsContext)
  if (!context) {
    throw new Error("useSettings must be used within SettingsProvider")
  }
  return context
}

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { user } = useAuth()
  const [soundEnabled, setSoundEnabled] = useState(() => dataRepository.getSettings(user?.username).soundEnabled)
  useEffect(() => {
    if (!soundEnabled) return
    const click = (event: MouseEvent) => {
      const control = event.target instanceof Element
        ? event.target.closest('button, a[href], select, input[type="radio"], input[type="checkbox"]')
        : null
      if (!control || control.matches(':disabled, [aria-disabled="true"], [data-quiz-feedback]')) return
      unlockQuizSound(() => playQuizSound('tap'))
    }
    document.addEventListener('click', click, true)
    return () => document.removeEventListener('click', click, true)
  }, [soundEnabled])
  const [darkMode, setDarkMode] = useState<boolean>(
    () => dataRepository.getSettings(user?.username).darkMode,
  )
  const [language, setLanguage] = useState<Lang>(() =>
    dataRepository.getSettings(user?.username).language,
  )

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode)
  }, [darkMode])

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  useEffect(() => {
    dataRepository.saveSettings(user?.username, { darkMode, language, soundEnabled })
  }, [user?.username, darkMode, language, soundEnabled])

  const t = useCallback(
    (key: TKey, params?: TParams) => translate(language, key, params),
    [language],
  )

  return (
    <SettingsContext.Provider
      value={{ soundEnabled, setSoundEnabled, darkMode, setDarkMode, language, setLanguage, t }}
    >
      {children}
    </SettingsContext.Provider>
  )
}
