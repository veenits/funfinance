import { useCallback, useEffect, useState } from 'react'
import { applyTheme, readStoredTheme, watchSystemTheme, writeStoredTheme } from './theme'
import type { ThemeChoice } from './theme'

/** Settings' Light/Dark/Match-this-device control. Applies immediately, no Save button. */
export function useTheme(): [ThemeChoice, (choice: ThemeChoice) => void] {
  const [choice, setChoice] = useState<ThemeChoice>(() => readStoredTheme())

  useEffect(() => {
    applyTheme(choice)
    if (choice !== 'system') return
    return watchSystemTheme(() => applyTheme(choice))
  }, [choice])

  const set = useCallback((next: ThemeChoice) => {
    writeStoredTheme(next)
    setChoice(next)
  }, [])

  return [choice, set]
}
