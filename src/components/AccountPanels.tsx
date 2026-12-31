import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { copy } from '../copy'
import { CURRENCY_CODES, CURRENCY_NAMES, isCurrencyCode, type CurrencyCode } from '../domain/currency'
import { chooseBring, chooseEmpty, requestCode, testSignIn, verifyCode } from '../lib/account'
import { ApiError } from '../lib/api'
import { authErrorMessage } from '../lib/auth-errors'
import type { ThemeChoice } from '../lib/theme'
import { btnPrimary, btnSecondary, errorText, fieldBase, fieldBorder, fieldBorderError, focusRing, label as labelClass, muted } from './ui'

const primary = `w-full ${btnPrimary}`
const choiceBtn = `w-full ${btnSecondary}`
const rowBtn = `flex min-h-12 w-full items-center justify-between gap-3 px-4 text-left text-sm font-medium text-stone-900 hover:bg-stone-100 dark:text-stone-100 dark:hover:bg-stone-700 ${focusRing} focus-visible:-outline-offset-2`
const list = 'divide-y divide-stone-200 overflow-hidden rounded-xl border border-stone-200 dark:divide-stone-700 dark:border-stone-700'

function wellFormedEmail(raw: string): boolean {
  const email = raw.trim().toLowerCase()
  if (email.length === 0 || email.length > 254) return false
  const at = email.indexOf('@')
  if (at <= 0 || email.indexOf('@', at + 1) !== -1) return false
  return email.slice(at + 1).includes('.')
}

function Shell({ title, onClose, children }: { title: string; onClose?: () => void; children: ReactNode }) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })
  useEffect(() => {
    headingRef.current?.focus()
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current?.()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [])
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-stone-900/40 sm:items-center sm:p-4 dark:bg-black/60">
      <section role="dialog" aria-modal="true" aria-labelledby="panel-title" className="pp-sheet w-full max-w-md rounded-t-2xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-xl sm:rounded-2xl dark:bg-stone-800">
        <div className="flex items-center justify-between gap-3">
          <h2 id="panel-title" ref={headingRef} tabIndex={-1} className="text-lg font-semibold text-stone-900 outline-none dark:text-stone-100">{title}</h2>
          {onClose && (
            <button type="button" onClick={onClose} className={btnSecondary}>
              {copy.menu.close}
            </button>
          )}
        </div>
        {children}
      </section>
    </div>
  )
}

export function MenuSheet({
  accountRow,
  email,
  onClose,
  onSettings,
  onSignIn,
  onLogOut,
}: {
  accountRow: 'in' | 'out' | 'pending'
  email: string
  onClose: () => void
  onSettings: () => void
  onSignIn: () => void
  onLogOut: () => void
}) {
  return (
    <Shell title={copy.menu.open} onClose={onClose}>
      {accountRow === 'in' && <p className={`mt-3 break-all text-sm ${muted}`}>{email}</p>}
      <div className={`mt-3 ${list}`}>
        <button type="button" className={rowBtn} onClick={onSettings}>
          {copy.menu.settings}
          <span aria-hidden="true">›</span>
        </button>
        {accountRow === 'in' ? (
          <button type="button" className={rowBtn} onClick={onLogOut}>{copy.menu.logOut}</button>
        ) : accountRow === 'out' ? (
          <button type="button" className={rowBtn} onClick={onSignIn}>
            {copy.menu.signedOutRow}
            <span aria-hidden="true">›</span>
          </button>
        ) : null}
      </div>
    </Shell>
  )
}

export function SettingsSheet({
  theme,
  currency,
  onTheme,
  onCurrency,
  onClose,
}: {
  theme: ThemeChoice
  currency: CurrencyCode
  onTheme: (choice: ThemeChoice) => void
  onCurrency: (code: CurrencyCode) => void
  onClose: () => void
}) {
  const options = [
    ['light', copy.settings.light],
    ['dark', copy.settings.dark],
    ['system', copy.settings.matchDevice],
  ] as const
  return (
    <Shell title={copy.settings.title} onClose={onClose}>
      <fieldset className="mt-4" role="radiogroup" aria-label={copy.settings.appearance}>
        <legend className={labelClass}>{copy.settings.appearance}</legend>
        <div className={`mt-2 ${list}`}>
          {options.map(([value, label]) => (
            <label key={value} className="flex min-h-12 cursor-pointer items-center gap-3 px-4 text-sm text-stone-900 hover:bg-stone-100 dark:text-stone-100 dark:hover:bg-stone-700">
              <input type="radio" name="appearance" value={value} checked={theme === value} onChange={() => onTheme(value)} className={`size-5 accent-teal-700 dark:accent-teal-300 ${focusRing}`} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className={`mt-4 block ${labelClass}`} htmlFor="settings-currency">
        {copy.settings.currency}
        <select
          id="settings-currency"
          value={currency}
          onChange={(event) => {
            if (isCurrencyCode(event.target.value)) onCurrency(event.target.value)
          }}
          className={`${fieldBase} ${fieldBorder} mt-2`}
        >
          {CURRENCY_CODES.map((code) => (
            <option key={code} value={code}>{CURRENCY_NAMES[code]} ({code})</option>
          ))}
        </select>
      </label>
    </Shell>
  )
}

/** Dev server only (import.meta.env.DEV), so it is not in the built app. Pair it with `npm run start:test`. */
function TestSignIn({ onDone }: { onDone: () => void }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    try {
      await testSignIn(username, password)
      onDone()
    } catch {
      setError("Test sign-in didn't work. Start the server with npm run start:test.")
    }
  }
  return (
    <form noValidate className="mt-5 space-y-3 border-t border-stone-200 pt-4 dark:border-stone-700" onSubmit={(event) => void submit(event)}>
      <p className={`text-sm ${muted}`}>Test account (local only)</p>
      <label className={`block ${labelClass}`} htmlFor="test-username">Username</label>
      <input id="test-username" autoComplete="off" autoCapitalize="none" value={username} onChange={(event) => setUsername(event.target.value)} className={`${fieldBase} ${fieldBorder}`} />
      <label className={`block ${labelClass}`} htmlFor="test-password">Password</label>
      <input id="test-password" type="password" autoComplete="off" value={password} onChange={(event) => setPassword(event.target.value)} className={`${fieldBase} ${fieldBorder}`} />
      <button type="submit" className={choiceBtn}>Sign in as test user</button>
      {error && <p role="alert" className={errorText}>{error}</p>}
    </form>
  )
}

export function SignInSheet({ onClose }: { onClose: () => void }) {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [wait, setWait] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    if (wait <= 0) return
    const id = window.setInterval(() => setWait((n) => (n <= 1 ? 0 : n - 1)), 1000)
    return () => window.clearInterval(id)
  }, [wait > 0])

  async function send() {
    if (busy || wait > 0) return
    if (!wellFormedEmail(email)) {
      setError(copy.auth.errorEmailInvalid)
      return
    }
    setBusy(true)
    setError('')
    try {
      await requestCode(email.trim())
      setSent(true)
      setWait(30)
    } catch (errorLike) {
      setError(authErrorMessage(errorLike, copy.auth.errorEmailInvalid, copy.auth.errorUnavailable, copy.auth.errorNetwork))
    } finally {
      setBusy(false)
    }
  }

  async function verify(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    if (!/^\d{6}$/.test(code)) {
      setError(copy.auth.errorCode)
      return
    }
    setBusy(true)
    setError('')
    try {
      await verifyCode(email.trim(), code)
      onClose()
    } catch (errorLike) {
      setError(errorLike instanceof ApiError && errorLike.status !== 503
        ? copy.auth.errorCode
        : authErrorMessage(errorLike, copy.auth.errorCode, copy.auth.errorUnavailable, copy.auth.errorNetwork))
      setBusy(false)
    }
  }

  return (
    <Shell title={copy.auth.title} onClose={onClose}>
      {!sent ? (
        <form noValidate className="mt-4 space-y-3" onSubmit={(event) => { event.preventDefault(); void send() }}>
          <label className={`block ${labelClass}`} htmlFor="account-email">{copy.auth.email}</label>
          <input
            id="account-email"
            type="email"
            autoComplete="email"
            autoFocus
            value={email}
            aria-invalid={error === copy.auth.errorEmailInvalid}
            onChange={(event) => setEmail(event.target.value)}
            className={`${fieldBase} ${error === copy.auth.errorEmailInvalid ? fieldBorderError : fieldBorder}`}
          />
          <button type="submit" className={primary} disabled={busy}>{copy.auth.emailContinue}</button>
        </form>
      ) : (
        <form className="mt-4 space-y-3" onSubmit={(event) => void verify(event)}>
          <p className="break-words text-sm text-stone-700 dark:text-stone-300">{copy.auth.codeSentTo(email.trim())}</p>
          <label className={`block ${labelClass}`} htmlFor="account-code">{copy.auth.codeLabel}</label>
          <input
            id="account-code"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            maxLength={6}
            value={code}
            aria-invalid={error === copy.auth.errorCode}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
            className={`${fieldBase} tracking-[0.3em] ${error === copy.auth.errorCode ? fieldBorderError : fieldBorder}`}
          />
          <button type="submit" className={primary} disabled={busy}>{copy.auth.continue}</button>
          <button type="button" className={choiceBtn} disabled={wait > 0 || busy} onClick={() => void send()}>
            {wait > 0 ? `${copy.auth.resend} (${wait}s)` : copy.auth.resend}
          </button>
        </form>
      )}
      {error && <p role="alert" className={`mt-3 ${errorText}`}>{error}</p>}
      {import.meta.env.DEV && !sent && <TestSignIn onDone={onClose} />}
    </Shell>
  )
}

export function BringSheet() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function bring() {
    if (busy) return
    setBusy(true)
    setError('')
    const ok = await chooseBring()
    if (!ok) {
      setError(copy.auth.errorNetwork)
      setBusy(false)
    }
  }
  return (
    <Shell title={copy.bringOrStart.title}>
      <p className="mt-2 text-sm text-stone-700 dark:text-stone-300">{copy.bringOrStart.body}</p>
      <div className="mt-5 grid gap-2">
        <button type="button" className={choiceBtn} disabled={busy} onClick={() => void bring()}>{copy.bringOrStart.bring}</button>
        <button type="button" className={choiceBtn} disabled={busy} onClick={() => void chooseEmpty()}>{copy.bringOrStart.startEmpty}</button>
      </div>
      <p className={`mt-3 text-sm ${muted}`}>{copy.bringOrStart.reassurance}</p>
      {error && <p role="alert" className={`mt-2 ${errorText}`}>{error}</p>}
    </Shell>
  )
}
