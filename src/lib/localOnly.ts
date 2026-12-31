/** Remembers that this device chose to use Fun Finance without an account, so the landing page stays out of the way. */
const KEY = 'funfinance.localOnly'

export function readLocalOnly(): boolean {
  return typeof localStorage !== 'undefined' && localStorage.getItem(KEY) === '1'
}

export function writeLocalOnly(): void {
  localStorage.setItem(KEY, '1')
}
