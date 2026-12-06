/**
 * Item 19 appearance: the class `dark` on `<html>`, driven by `localStorage['funfinance.theme']`.
 * Device-only, never synced to the account (architect-item-19-storage.md, DR-9).
 */

export type ThemeChoice = 'light' | 'dark' | 'system'

const STORAGE_KEY = 'funfinance.theme'

function isThemeChoice(value: unknown): value is ThemeChoice {
  return value === 'light' || value === 'dark' || value === 'system'
}

/** Missing means `system` (Match this device). */
export function readStoredTheme(): ThemeChoice {
  if (typeof localStorage === 'undefined') return 'system'
  const stored = localStorage.getItem(STORAGE_KEY)
  return isThemeChoice(stored) ? stored : 'system'
}

export function writeStoredTheme(choice: ThemeChoice): void {
  localStorage.setItem(STORAGE_KEY, choice)
}

function prefersDark(): boolean {
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches
}

function shouldApplyDark(choice: ThemeChoice): boolean {
  if (choice === 'dark') return true
  if (choice === 'light') return false
  return prefersDark()
}

/** Adds or removes `dark` on `<html>`. Called before React paints, and again on every change. */
export function applyTheme(choice: ThemeChoice): void {
  document.documentElement.classList.toggle('dark', shouldApplyDark(choice))
}

/** Call once at startup, before paint — see `index.html`'s inline script for the pre-paint pass. */
export function initTheme(): void {
  applyTheme(readStoredTheme())
}

/** Runs `onChange` whenever `system` is selected and the OS theme flips. Returns an unsubscribe. */
export function watchSystemTheme(onChange: () => void): () => void {
  if (typeof matchMedia === 'undefined') return () => undefined
  const media = matchMedia('(prefers-color-scheme: dark)')
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}
