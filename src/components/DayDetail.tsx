import { useEffect, useRef, useState } from 'react'
import { directionOf, formatMoney, formatSigned, labelOf } from '../domain'
import type { DayDetail as Detail, IsoDate, Transaction, TransactionInput, ValidationResult } from '../domain'
import { copy } from '../copy'
import { TransactionForm } from './TransactionForm'
import { UndoToast } from './UndoToast'
import { createUndoBuffer, type UndoBuffer } from '../lib/undoBuffer'
import { readStoredCurrency } from '../domain/currency'
import { amountText, btnQuiet, btnSecondary, heading, muted } from './ui'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** Below `lg` the detail is a bottom sheet, so a tapped day is answered on screen. On desktop it sits beside the calendar. */
const PANEL =
  'fixed inset-x-0 bottom-0 z-30 mx-auto max-h-[65dvh] max-w-2xl overflow-y-auto overscroll-contain rounded-t-2xl border border-stone-300 bg-white px-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_-8px_30px_rgba(28,25,23,0.18)] lg:static lg:z-auto lg:max-h-none lg:overflow-visible lg:rounded-2xl lg:border-stone-200 lg:pb-4 lg:shadow-none dark:border-stone-600 dark:bg-stone-800'

/** Item 5: the "Deleted · Undo" toast stays up about this long. */
const UNDO_MS = 5000

function prettyDate(iso: string) {
  const [, m, d] = iso.split('-').map(Number)
  return `${MONTHS[m - 1]} ${d}`
}

export function DayDetail({
  detail,
  today,
  onClose,
  onUpdate,
  onDelete,
  onAddOnThisDay,
  onRestore,
}: {
  detail: Detail
  today: IsoDate
  onClose: () => void
  onUpdate: (id: string, input: TransactionInput) => Promise<ValidationResult>
  onDelete: (id: string) => Promise<Transaction | undefined>
  onAddOnThisDay: () => void
  onRestore: (row: Transaction) => Promise<void>
}) {
  const currency = readStoredCurrency()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [pendingUndo, setPendingUndo] = useState<Transaction | null>(null)
  const sectionRef = useRef<HTMLElement>(null)
  // One pending delete at a time; the buffer owns the 5-second window.
  const undoRef = useRef<UndoBuffer<Transaction> | null>(null)
  if (undoRef.current === null) {
    undoRef.current = createUndoBuffer<Transaction>(UNDO_MS, () => setPendingUndo(null))
  }
  useEffect(() => {
    const buffer = undoRef.current
    return () => buffer?.clear()
  }, [])
  // Move focus into the detail when a day opens (component is keyed by date).
  useEffect(() => {
    const sheet = sectionRef.current
    sheet?.focus()
    // Where the detail is a bottom sheet, lift the tapped day into view above it.
    const day = document.querySelector(`[data-date="${detail.date}"]`)
    if (!sheet || !day || getComputedStyle(sheet).position !== 'fixed') return
    const covered = day.getBoundingClientRect().bottom - sheet.getBoundingClientRect().top + 8
    if (covered > 0) window.scrollBy({ top: covered })
  }, [])

  async function handleDelete(t: Transaction) {
    const removed = await onDelete(t.id)
    if (removed) {
      undoRef.current?.push(removed)
      setPendingUndo(removed)
    }
    // The row is gone: land on the day detail, not the page body.
    sectionRef.current?.focus()
  }

  async function handleUndo() {
    const row = undoRef.current?.take()
    setPendingUndo(null)
    if (row) await onRestore(row)
    sectionRef.current?.focus()
  }

  return (
    <section ref={sectionRef} tabIndex={-1} aria-label={`${prettyDate(detail.date)} details`} className={`focus:outline-none focus-visible:outline-2 focus-visible:outline-teal-700 dark:focus-visible:outline-teal-300 ${PANEL}`}>
      <div className="sticky top-0 z-10 flex items-center justify-between gap-2 bg-white pt-3 dark:bg-stone-800">
        <h3 className={heading}>{prettyDate(detail.date)}</h3>
        <button type="button" onClick={onClose} className={btnQuiet}>
          {copy.detail.close}
        </button>
      </div>
      <p className="mt-1 text-sm text-stone-800 dark:text-stone-200" data-testid="day-summary-line">
        {`Allowance ${formatMoney(detail.allowanceCents, currency)} · Spent ${formatMoney(detail.spentCents, currency)} · `}
        <span className={`font-semibold ${amountText[detail.state]}`}>{formatSigned(detail.valueCents ?? 0, { currency })}</span>
      </p>

      {detail.items.length === 0 ? (
        <p className={`mt-3 text-sm ${muted}`}>{copy.detail.empty}</p>
      ) : (
        <ul className="mt-3 divide-y divide-stone-200 border-t border-stone-200 dark:divide-stone-700 dark:border-stone-700">
          {detail.items.map((t) => {
            const isIn = directionOf(t.category) === 'in'
            return (
              <li key={t.id} className="py-2" data-testid="day-item">
                {editingId === t.id ? (
                  <TransactionForm
                    today={today}
                    existing={t}
                    onCancel={() => setEditingId(null)}
                    onSubmit={async (input) => {
                      const r = await onUpdate(t.id, input)
                      if (r.ok) setEditingId(null)
                      return r
                    }}
                  />
                ) : (
                  <div>
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="min-w-0 break-words text-sm font-medium text-stone-900 dark:text-stone-100">{labelOf(t.category)}</p>
                      <p className={`whitespace-nowrap text-sm font-semibold tabular-nums ${isIn ? amountText.green : 'text-stone-900 dark:text-stone-100'}`}>
                        {isIn ? '+' : '−'}{formatMoney(t.amountCents, currency)}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <p className={`text-xs ${muted}`}>{isIn ? copy.detail.in : copy.detail.out}</p>
                      <div className="-mr-3 flex gap-1">
                        <button type="button" onClick={() => setEditingId(t.id)} aria-label={`${copy.detail.edit} ${labelOf(t.category)}`} className={btnQuiet}>
                          {copy.detail.edit}
                        </button>
                        <button type="button" onClick={() => void handleDelete(t)} aria-label={`${copy.detail.delete} ${labelOf(t.category)}`} className={btnQuiet}>
                          {copy.detail.delete}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {detail.state !== 'future' && (
        <button type="button" id="add-on-this-day" onClick={onAddOnThisDay} className={`mt-3 w-full ${btnSecondary}`}>
          {copy.detail.addOnThisDay}
        </button>
      )}

      {pendingUndo && <UndoToast onUndo={() => void handleUndo()} />}
    </section>
  )
}
