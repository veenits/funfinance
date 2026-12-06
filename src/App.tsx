import { useEffect, useMemo, useRef, useState } from 'react'
import { addMonths, computeMonth, computeRemainder, dayDetail, monthKeyOf, spendByCategory } from './domain'
import type { IsoDate, TransactionInput } from './domain'
import { copy } from './copy'
import { CalendarGrid } from './components/CalendarGrid'
import { DayDetail } from './components/DayDetail'
import { IncomeCard } from './components/IncomeCard'
import { MonthLeftLine } from './components/MonthLeftLine'
import { MonthNav } from './components/MonthNav'
import { PerDayHeader } from './components/PerDayHeader'
import { QuickAddSheet } from './components/QuickAddSheet'
import { TodayLine } from './components/TodayLine'
import { TransactionForm } from './components/TransactionForm'
import { WhereItWent } from './components/WhereItWent'
import { addTransaction, deleteTransaction, restoreTransaction, updateTransaction } from './lib/repo'
import { rememberLastSpendCategory } from './lib/lastSpendCategory'
import { useMonthTransactions } from './lib/useMonthTransactions'
import { usePrevMonthIncome } from './lib/usePrevMonthIncome'
import { useToday } from './lib/useToday'
import { chooseBring, chooseEmpty, checkSession, getAccountState, logOut, requestCode, subscribeAccount, verifyCode, type AccountState } from './lib/account'
import { ApiError } from './lib/api'
import { CURRENCY_CODES, CURRENCY_NAMES, readStoredCurrency, writeStoredCurrency, type CurrencyCode } from './domain/currency'
import { useTheme } from './lib/useTheme'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

function AccountSheet({ onClose }: { onClose: () => void }) {
  const account = getAccountState()
  const [email, setEmail] = useState(account.status === 'codeSent' ? account.email : '')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(account.status === 'codeSent')
  const [wait, setWait] = useState(account.status === 'codeSent' ? 30 : 0)
  const [error, setError] = useState('')
  useEffect(() => { if (!wait) return; const id = window.setInterval(() => setWait((n) => Math.max(0, n - 1)), 1000); return () => window.clearInterval(id) }, [wait])
  async function send() {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError(copy.auth.errorEmailInvalid)
    try { await requestCode(email.trim()); setSent(true); setWait(30); setError('') } catch { setError(copy.auth.errorNetwork) }
  }
  async function verify() {
    if (!/^\d{6}$/.test(code)) return setError(copy.auth.errorCode)
    try { await verifyCode(email.trim(), code); onClose() } catch (errorLike) { setError(errorLike instanceof ApiError ? copy.auth.errorCode : copy.auth.errorNetwork) }
  }
  return <div className="fixed inset-0 z-50 flex items-end justify-center bg-stone-900/40 p-4 sm:items-center">
    <section role="dialog" aria-modal="true" aria-labelledby="account-title" className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
      <div className="flex items-start justify-between"><h2 id="account-title" className="text-lg font-semibold text-stone-900">{copy.auth.title}</h2><button type="button" onClick={onClose} className="rounded-full px-3 py-1 text-sm">{copy.detail.close}</button></div>
      {!sent ? <form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); void send() }}><label className="block text-sm font-medium text-stone-700" htmlFor="account-email">{copy.auth.email}</label><input id="account-email" type="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-stone-300 px-3 py-2 text-base" /><button className="rounded-full bg-stone-800 px-5 py-2 text-sm font-medium text-white">{copy.auth.emailContinue}</button></form> : <form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); void verify() }}><p className="text-sm text-stone-700">{copy.auth.codeSentTo(email)}</p><label className="block text-sm font-medium text-stone-700" htmlFor="account-code">{copy.auth.codeLabel}</label><input id="account-code" inputMode="numeric" autoFocus maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} className="w-full rounded-xl border border-stone-300 px-3 py-2 text-base tracking-[.3em]" /><button className="rounded-full bg-stone-800 px-5 py-2 text-sm font-medium text-white">{copy.auth.continue}</button><button type="button" disabled={wait > 0} onClick={() => void send()} className="ml-2 rounded-full border border-stone-300 px-4 py-2 text-sm disabled:opacity-50">{wait > 0 ? `${copy.auth.resend} (${wait}s)` : copy.auth.resend}</button></form>}
      {!sent ? <form noValidate className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); void send() }}><label className="block text-sm font-medium text-stone-700" htmlFor="account-email">{copy.auth.email}</label><input id="account-email" type="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-stone-300 px-3 py-2 text-base" /><button className="rounded-full bg-stone-800 px-5 py-2 text-sm font-medium text-white">{copy.auth.emailContinue}</button></form> : <form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); void verify() }}><p className="text-sm text-stone-700">{copy.auth.codeSentTo(email)}</p><label className="block text-sm font-medium text-stone-700" htmlFor="account-code">{copy.auth.codeLabel}</label><input id="account-code" inputMode="numeric" autoFocus maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} className="w-full rounded-xl border border-stone-300 px-3 py-2 text-base tracking-[.3em]" /><button className="rounded-full bg-stone-800 px-5 py-2 text-sm font-medium text-white">{copy.auth.continue}</button><button type="button" disabled={wait > 0} onClick={() => void send()} className="ml-2 rounded-full border border-stone-300 px-4 py-2 text-sm disabled:opacity-50">{wait > 0 ? `${copy.auth.resend} (${wait}s)` : copy.auth.resend}</button></form>}
      {error && <p role="alert" className="mt-3 text-sm text-rose-800">{error}</p>}
    </section>
  </div>
}

function BringSheet({ email }: { email: string }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  return <div className="fixed inset-0 z-50 flex items-end justify-center bg-stone-900/40 p-4 sm:items-center"><section role="dialog" aria-modal="true" aria-labelledby="bring-title" className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl"><h2 id="bring-title" className="text-lg font-semibold text-stone-900">{copy.bringOrStart.title}</h2><p className="mt-2 text-sm text-stone-700">{copy.bringOrStart.body}</p><div className="mt-5 grid gap-2"><button disabled={busy} onClick={async () => { setBusy(true); if (!(await chooseBring(email))) { setError(copy.auth.errorNetwork); setBusy(false) } }} className="rounded-full bg-stone-800 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">{copy.bringOrStart.bring}</button><button disabled={busy} onClick={() => void chooseEmpty(email)} className="rounded-full border border-stone-300 px-4 py-2 text-sm font-medium text-stone-800 disabled:opacity-50">{copy.bringOrStart.startEmpty}</button></div><p className="mt-3 text-xs text-stone-600">{copy.bringOrStart.reassurance}</p>{error && <p role="alert" className="mt-2 text-sm text-rose-800">{error}</p>}</section></div>
}

export default function App() {
  const today = useToday()
  const [month, setMonth] = useState(() => monthKeyOf(today))
  const [selected, setSelected] = useState<string | null>(null)
  const [account, setAccount] = useState<AccountState>(() => getAccountState())
  const [accountSheet, setAccountSheet] = useState(false)
  const [settings, setSettings] = useState(false)
  const [menu, setMenu] = useState(false)
  const [theme, setTheme] = useTheme()
  const [currency, setCurrency] = useState<CurrencyCode>(() => readStoredCurrency())
  useEffect(() => subscribeAccount(setAccount), [])
  useEffect(() => { void checkSession() }, [])
  const txs = useMonthTransactions(month)
  const prevIncome = usePrevMonthIncome(month)

  // F4: any write re-runs the live query, which re-runs this memo. No reload step.
  const view = useMemo(() => computeMonth(txs ?? [], month, today, prevIncome ?? 0), [txs, month, today, prevIncome])
  const detail = useMemo(
    () => (selected && selected.startsWith(month) ? dayDetail(txs ?? [], selected, view) : null),
    [txs, selected, month, view],
  )
  // Item 9: the month on screen only; updates with no reload when a transaction changes.
  const whereRows = useMemo(() => spendByCategory(txs ?? []), [txs])

  // A day that stops being elapsed (clock moved back) can't stay selected.
  useEffect(() => {
    if (selected && detail?.state === 'future') setSelected(null)
  }, [selected, detail])

  const [y, m] = month.split('-').map(Number)
  const go = (n: number) => {
    setMonth((mk) => addMonths(mk, n))
    setSelected(null)
  }
  const goToday = () => {
    setMonth(monthKeyOf(today))
    setSelected(null)
  }
  // Item 20: closing the day panel returns focus to that day's button, not wherever the panel's Close button was.
  const closeDetail = (date: string) => {
    setSelected(null)
    requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(`[data-date="${date}"]`)?.focus())
  }
  const add = async (input: TransactionInput) => {
    const result = await addTransaction(input, today)
    // Item 3: the sheet and the main form preselect the last spend category; income never replaces it.
    if (result.ok) rememberLastSpendCategory(result.value.category)
    return result
  }
  // Item 12: bumped by the income card's "Add income" button to focus Advanced entry with Pay preselected.
  const [incomeFocusRequest, setIncomeFocusRequest] = useState(0)
  const [sheet, setSheet] = useState<{ date?: IsoDate } | null>(null)
  const fabRef = useRef<HTMLButtonElement>(null)
  const closeSheet = () => {
    const fromDetail = sheet?.date !== undefined
    setSheet(null)
    if (fromDetail) requestAnimationFrame(() => document.getElementById('add-on-this-day')?.focus())
    else fabRef.current?.focus()
  }

  // Item 10: current month with real income only — hidden by item 6's prompt/estimate states and on other months.
  const remainder = useMemo(
    () =>
      month === monthKeyOf(today)
        ? computeRemainder(view.earnedCents, view.spentCents, view.daysInMonth, Number(today.slice(8, 10)))
        : null,
    [view, month, today],
  )

  return (
    <div className="min-h-screen">
      <header className="border-b border-stone-200 bg-white/70 backdrop-blur">
        <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-stone-900">{copy.appName}</h1>
            <p className="max-w-md text-sm text-stone-600">{copy.tagline}</p>
          </div>
            <div className="relative"><button type="button" aria-label={copy.menu.open} onClick={() => setMenu((open) => !open)} className="rounded-full border border-stone-300 px-3 py-1 text-sm">{copy.menu.open}</button>{menu && <div className="absolute right-0 z-20 mt-2 w-48 rounded-xl border border-stone-200 bg-white p-2 shadow-lg"><button type="button" className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-stone-100" onClick={() => { setSettings(true); setMenu(false) }}>{copy.menu.settings}</button>{account.status === 'signedIn' ? <button type="button" className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-stone-100" onClick={() => { void logOut(); setMenu(false) }}>{copy.menu.logOut}</button> : <button type="button" className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-stone-100" onClick={() => { setAccountSheet(true); setMenu(false) }}>{copy.menu.signedOutRow}</button>}</div>}</div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 px-4 py-5 pb-16 lg:max-w-[63rem]">
        {txs === undefined ? (
          <p role="status" className="text-sm text-stone-600">{copy.loading}</p>
        ) : (
          <>
            {view.allowanceSource === 'none' ? (
              <IncomeCard onAddIncome={() => setIncomeFocusRequest((n) => n + 1)} />
            ) : (
              <>
                <TodayLine view={view} />
                {remainder && <MonthLeftLine remainder={remainder} />}
                <PerDayHeader view={view} />
              </>
            )}
            <MonthNav
              label={`${MONTHS[m - 1]} ${y}`}
              isCurrentMonth={month === monthKeyOf(today)}
              onPrevious={() => go(-1)}
              onNext={() => go(1)}
              onToday={goToday}
            />
            <div className="grid gap-4 lg:grid-cols-[42rem_18rem] lg:items-start">
              <div className="lg:col-start-1 lg:row-start-1">
                <CalendarGrid view={view} today={today} selected={selected} onSelect={(d) => setSelected((s) => (s === d ? null : d))} />
              </div>
              <div className="lg:col-start-2 lg:row-start-1 lg:row-span-3">
                {detail ? (
                  <DayDetail
                    key={detail.date}
                    detail={detail}
                    today={today}
                    onClose={() => closeDetail(detail.date)}
                    onUpdate={(id, input) => updateTransaction(id, input, today)}
                    onDelete={deleteTransaction}
                    onAddOnThisDay={() => setSheet({ date: detail.date })}
                    onRestore={restoreTransaction}
                  />
                ) : (
                  <p data-testid="select-day-prompt" className="hidden text-sm text-stone-600 lg:block">
                    {copy.detail.selectPrompt}
                  </p>
                )}
              </div>
              <div className="lg:col-start-1 lg:row-start-2">
                <WhereItWent rows={whereRows} />
              </div>
              <div className="lg:col-start-1 lg:row-start-3">
                <section aria-labelledby="add-title" className="rounded-2xl border border-stone-200 bg-white p-4">
                  <h2 id="add-title" className="mb-3 text-base font-semibold text-stone-900">{copy.form.addTitle}</h2>
                  <TransactionForm
                    today={today}
                    onSubmit={add}
                    presetRequest={incomeFocusRequest || undefined}
                    presetCategory="pay"
                  />
                </section>
              </div>
            </div>
          </>
        )}
      </main>

      <footer className="border-t border-stone-200 px-4 py-6 text-center text-xs text-stone-600">{copy.footer}</footer>

      <p className="mx-auto max-w-2xl px-4 pb-4 text-center text-xs text-stone-600">{account.status === 'signedIn' ? copy.status.signedIn : copy.status.signedOut}</p>

      <button
        ref={fabRef}
        type="button"
        aria-label={copy.quickAdd.open}
        onClick={() => setSheet({})}
        className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-stone-800 text-2xl font-medium text-stone-50 shadow-lg transition hover:bg-stone-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
      >
        +
      </button>
      {sheet && <QuickAddSheet today={today} date={sheet.date} onSubmit={add} onClose={closeSheet} />}
      {accountSheet && <AccountSheet onClose={() => setAccountSheet(false)} />}
      {account.status === 'signedIn' && account.choiceNeeded && <BringSheet email={account.email} />}
      {settings && <div className="fixed inset-0 z-50 flex items-end justify-center bg-stone-900/40 p-4 sm:items-center"><section role="dialog" aria-modal="true" aria-labelledby="settings-title" className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl"><div className="flex items-start justify-between"><h2 id="settings-title" className="text-lg font-semibold text-stone-900">{copy.settings.title}</h2><button type="button" onClick={() => setSettings(false)} className="rounded-full px-3 py-1 text-sm">{copy.detail.close}</button></div><fieldset className="mt-4"><legend className="text-sm font-medium text-stone-700">{copy.settings.appearance}</legend><div className="mt-2 grid gap-2">{([['light', copy.settings.light], ['dark', copy.settings.dark], ['system', copy.settings.matchDevice]] as const).map(([value, label]) => <label key={value} className="flex items-center gap-2 text-sm"><input type="radio" name="theme" checked={theme === value} onChange={() => setTheme(value)} />{label}</label>)}</div></fieldset><label className="mt-4 block text-sm font-medium text-stone-700">{copy.settings.currency}<select value={currency} onChange={(e) => { const next = e.target.value as CurrencyCode; writeStoredCurrency(next); setCurrency(next) }} className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2">{CURRENCY_CODES.map((code) => <option key={code} value={code}>{code} · {CURRENCY_NAMES[code]}</option>)}</select></label></section></div>}
    </div>
  )
}
