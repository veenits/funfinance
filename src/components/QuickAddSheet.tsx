import { useEffect, useRef, useState } from 'react'
import { CATEGORIES } from '../domain'
import type { IsoDate, ValidationResult } from '../domain'
import type { TransactionInput } from '../domain'
import { copy } from '../copy'
import { readLastSpendCategory } from '../lib/lastSpendCategory'

/** Device-local short date for the sheet's fixed-day line, parsed from the ISO string. */
function friendlyDate(date: IsoDate): string {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
}

/**
 * Item 3: fast entry sheet opened from the "+" control. Amount is focused when it opens
 * (the numeric keypad is up with no extra tap), categories are one-tap buttons, and the
 * last spend category is preselected. `date` stays fixed for the sheet's life; item 4
 * passes a past day, the "+" entry passes today.
 */
export function QuickAddSheet({
  today,
  date = today,
  onSubmit,
  onClose,
}: {
  today: IsoDate
  date?: IsoDate
  onSubmit: (input: TransactionInput) => Promise<ValidationResult>
  onClose: () => void
}) {
  const amountRef = useRef<HTMLInputElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState<string>(() => readLastSpendCategory())
  const [error, setError] = useState<{ field: 'amount' | 'category' | 'date' | 'save'; message: string } | null>(null)
  const [busy, setBusy] = useState(false)

  // Focus the amount once, when the sheet mounts. Reading onClose through a ref keeps the
  // effect from re-running when the parent re-renders (a new close handler each time), which
  // used to steal keyboard focus back into the sheet after a save and then drop it to <body>.
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })
  useEffect(() => {
    amountRef.current?.focus()
    const previousBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current()
      if (e.key !== 'Tab') return
      const focusable = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])') ?? [])
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousBodyOverflow
    }
  }, [])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      const result = await onSubmit({ amount, category, date })
      if (!result.ok) {
        setError({ field: result.field, message: result.message })
        return
      }
      onClose()
    } catch {
      setError({ field: 'save', message: copy.form.saveError })
    } finally {
      setBusy(false)
    }
  }

  const group = (direction: 'in' | 'out', label: string) => (
    <div>
      <p className="mb-1 text-sm font-medium text-stone-700">{label}</p>
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.filter((c) => c.direction === direction).map((c) => {
          const selected = category === c.id
          return (
            <button
              key={c.id}
              type="button"
              aria-pressed={selected}
              onClick={() => setCategory(c.id)}
              className={`rounded-full px-3 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-700 ${
                selected ? 'bg-stone-800 text-stone-50' : 'border border-stone-300 text-stone-800 hover:bg-stone-100'
              }`}
            >
              {c.label}
            </button>
          )
        })}
      </div>
    </div>
  )

  const isToday = date === today
  const title = isToday ? copy.quickAdd.title : copy.quickAdd.titleOnDay(friendlyDate(date))

  return (
    <div ref={dialogRef} className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={title}>
      <div aria-hidden="true" onClick={onClose} className="absolute inset-0 cursor-default bg-stone-900/40" />
      <div className="pp-sheet absolute inset-x-0 bottom-0 max-h-[100dvh] overflow-y-auto rounded-t-2xl bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-xl sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:w-full sm:max-w-md sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-stone-900">{title}</h2>
            <p className="text-sm text-stone-600">{isToday ? copy.quickAdd.todayLabel : friendlyDate(date)}</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-full border border-stone-300 px-3 py-1 text-sm text-stone-800 hover:bg-stone-100">
            {copy.quickAdd.close}
          </button>
        </div>
        <form onSubmit={submit} noValidate className="space-y-3" aria-label={title}>
          <div>
            <label htmlFor="quick-amount" className="mb-1 block text-sm font-medium text-stone-700">{copy.form.amount}</label>
            <input
              ref={amountRef}
              id="quick-amount"
              inputMode="decimal"
              autoComplete="off"
              placeholder="12.40"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              aria-invalid={error?.field === 'amount'}
              aria-describedby={error?.field === 'amount' ? 'quick-amount-error' : undefined}
              className={`w-full rounded-xl border bg-white px-3 py-2 text-base text-stone-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-700 ${
                error?.field === 'amount' ? 'border-rose-600' : 'border-stone-300'
              }`}
            />
            {error?.field === 'amount' && (
              <p id="quick-amount-error" role="alert" className="mt-1 text-sm text-rose-800">
                {error.message}
              </p>
            )}
          </div>
          <fieldset className="space-y-3">
            <legend className="sr-only">{copy.form.category}</legend>
            {group('out', copy.form.moneyOut)}
            {group('in', copy.form.moneyIn)}
          </fieldset>
          {error?.field === 'save' && <p role="alert" className="text-sm text-rose-800">{error.message}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-full bg-stone-800 px-5 py-2.5 text-sm font-medium text-stone-50 transition hover:bg-stone-700 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            {copy.quickAdd.save}
          </button>
        </form>
      </div>
    </div>
  )
}
