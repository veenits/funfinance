import { useEffect, useRef, useState } from 'react'
import { directionOf, formatMoney, formatSigned, labelOf } from '../domain'
import type { DayDetail as Detail, IsoDate, Transaction, TransactionInput, ValidationResult } from '../domain'
import { copy } from '../copy'
import { ConfirmDialog } from './ConfirmDialog'
import { TransactionForm } from './TransactionForm'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const TEXT = { green: 'text-emerald-800', red: 'text-rose-800', neutral: 'text-stone-700', future: 'text-stone-700' } as const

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
}: {
  detail: Detail
  today: IsoDate
  onClose: () => void
  onUpdate: (id: string, input: TransactionInput) => Promise<ValidationResult>
  onDelete: (id: string) => Promise<void>
  onAddOnThisDay: () => void
}) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<Transaction | null>(null)
  const sectionRef = useRef<HTMLElement>(null)
  // Move focus into the detail when a day opens (component is keyed by date).
  useEffect(() => {
    sectionRef.current?.focus()
  }, [])

  return (
    <section ref={sectionRef} tabIndex={-1} aria-label={`${prettyDate(detail.date)} details`} className="focus:outline-none focus-visible:outline-2 focus-visible:outline-teal-700 rounded-2xl border border-stone-200 bg-white p-4">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-base font-semibold text-stone-900">{prettyDate(detail.date)}</h3>
        <button type="button" onClick={onClose} className="rounded-full px-3 py-1 text-sm font-medium text-stone-700 hover:bg-stone-100">
          {copy.detail.close}
        </button>
      </div>
      <p className="mt-1 text-sm text-stone-800" data-testid="day-summary-line">
        {`Allowance ${formatMoney(detail.allowanceCents)} · Spent ${formatMoney(detail.spentCents)} · `}
        <span className={`font-semibold ${TEXT[detail.state]}`}>{formatSigned(detail.valueCents ?? 0)}</span>
      </p>

      {detail.items.length === 0 ? (
        <p className="mt-3 text-sm text-stone-600">{copy.detail.empty}</p>
      ) : (
        <ul className="mt-3 divide-y divide-stone-100">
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
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-stone-900">{labelOf(t.category)}</p>
                      <p className="text-xs text-stone-600">{isIn ? copy.detail.in : copy.detail.out}</p>
                    </div>
                    <p className={`text-sm font-semibold tabular-nums ${isIn ? 'text-emerald-800' : 'text-stone-900'}`}>
                      {isIn ? '+' : '−'}{formatMoney(t.amountCents)}
                    </p>
                    <div className="flex gap-1">
                      <button type="button" onClick={() => setEditingId(t.id)} aria-label={`${copy.detail.edit} ${labelOf(t.category)}`} className="rounded-full px-3 py-1 text-sm text-stone-800 hover:bg-stone-100">
                        {copy.detail.edit}
                      </button>
                      <button type="button" id={`del-${t.id}`} onClick={() => setDeleting(t)} aria-label={`${copy.detail.delete} ${labelOf(t.category)}`} className="rounded-full px-3 py-1 text-sm text-stone-800 hover:bg-stone-100">
                        {copy.detail.delete}
                      </button>
                    </div>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {detail.state !== 'future' && (
        <button
          type="button"
          id="add-on-this-day"
          onClick={onAddOnThisDay}
          className="mt-3 w-full rounded-full border border-stone-300 px-4 py-2 text-sm font-medium text-stone-800 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
        >
          {copy.detail.addOnThisDay}
        </button>
      )}

      {deleting && (
        <ConfirmDialog
          onCancel={() => {
            const id = deleting.id
            setDeleting(null)
            // Back to the Delete button that opened the dialog.
            requestAnimationFrame(() => document.getElementById(`del-${id}`)?.focus())
          }}
          onConfirm={async () => {
            const id = deleting.id
            setDeleting(null)
            await onDelete(id)
            // The row is gone: land on the day detail, not the page body.
            sectionRef.current?.focus()
          }}
        />
      )}
    </section>
  )
}
