import { useEffect, useRef, useState } from 'react'
import { CATEGORIES } from '../domain'
import type { Category, IsoDate, Transaction, TransactionInput, ValidationResult } from '../domain'
import { copy } from '../copy'
import { readLastSpendCategory } from '../lib/lastSpendCategory'
import { btnPrimary, btnSecondary, errorText, fieldBase, fieldBorder, fieldBorderError, label } from './ui'

type Field = 'amount' | 'category' | 'date'

/** Add mode (no `existing`) or edit mode. Validation lives in the domain; this only shows its message. */
export function TransactionForm({
  today,
  existing,
  onSubmit,
  onCancel,
  presetRequest,
  presetCategory,
}: {
  today: IsoDate
  existing?: Transaction
  onSubmit: (input: TransactionInput) => Promise<ValidationResult>
  onCancel?: () => void
  /** Item 12: bump this (e.g. a counter) to re-focus the amount field and preselect `presetCategory`. */
  presetRequest?: number
  presetCategory?: Category
}) {
  const editing = Boolean(existing)
  const amountRef = useRef<HTMLInputElement>(null)
  const [amount, setAmount] = useState(existing ? (existing.amountCents / 100).toFixed(2) : '')
  const [category, setCategory] = useState<string>(existing?.category ?? readLastSpendCategory())
  const [date, setDate] = useState<string>(existing?.date ?? today)
  const dateEdited = useRef(false)
  // Add form: follow the clock (e.g. past midnight) until the user picks a date themselves.
  useEffect(() => {
    if (!editing && !dateEdited.current) setDate(today)
  }, [today, editing])
  // Item 12: the "Add income" card asks this form to focus on Amount with Pay preselected.
  useEffect(() => {
    if (presetRequest === undefined || presetCategory === undefined) return
    setCategory(presetCategory)
    amountRef.current?.focus()
  }, [presetRequest])
  const [error, setError] = useState<{ field: Field | 'save'; message: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const idp = editing ? 'edit' : 'add'

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      const result = await onSubmit({ amount, category, date })
      if (!result.ok) {
        setError({ field: result.field, message: result.message })
        document.getElementById(`${idp}-${result.field}`)?.focus()
        return
      }
      setError(null)
      if (!editing) {
        setAmount('')
        dateEdited.current = false
        setDate(today)
        amountRef.current?.focus()
      }
    } catch {
      setError({ field: 'save', message: copy.form.saveError })
    } finally {
      setBusy(false)
    }
  }

  const border = (f: Field) => (error?.field === f ? fieldBorderError : fieldBorder)
  const msg = (f: Field) =>
    error?.field === f ? (
      <p id={`${idp}-${f}-error`} role="alert" className={`mt-1 ${errorText}`}>
        {error.message}
      </p>
    ) : null

  return (
    <form onSubmit={submit} noValidate className="space-y-3" aria-label={editing ? copy.form.editTitle : copy.form.addTitle}>
      {/* Editing happens inside the narrow day panel, so its fields stack. */}
      <div className={`grid gap-3 ${editing ? '' : 'sm:grid-cols-3'}`}>
        <div>
          <label htmlFor={`${idp}-amount`} className={`mb-1 block ${label}`}>{copy.form.amount}</label>
          <input
            ref={amountRef}
            id={`${idp}-amount`}
            inputMode="decimal"
            autoComplete="off"
            placeholder="12.40"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            aria-invalid={error?.field === 'amount'}
            aria-describedby={error?.field === 'amount' ? `${idp}-amount-error` : undefined}
            className={`${fieldBase} ${border('amount')}`}
          />
          {msg('amount')}
        </div>
        <div>
          <label htmlFor={`${idp}-category`} className={`mb-1 block ${label}`}>{copy.form.category}</label>
          <select
            id={`${idp}-category`}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-invalid={error?.field === 'category'}
            className={`${fieldBase} ${border('category')}`}
          >
            <optgroup label={copy.form.moneyIn}>
              {CATEGORIES.filter((c) => c.direction === 'in').map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </optgroup>
            <optgroup label={copy.form.moneyOut}>
              {CATEGORIES.filter((c) => c.direction === 'out').map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </optgroup>
          </select>
          {msg('category')}
        </div>
        <div>
          <label htmlFor={`${idp}-date`} className={`mb-1 block ${label}`}>{copy.form.date}</label>
          <input
            id={`${idp}-date`}
            type="date"
            max={today}
            value={date}
            onChange={(e) => {
              dateEdited.current = true
              setDate(e.target.value)
            }}
            aria-invalid={error?.field === 'date'}
            aria-describedby={error?.field === 'date' ? `${idp}-date-error` : undefined}
            className={`${fieldBase} ${border('date')}`}
          />
          {msg('date')}
        </div>
      </div>
      {error?.field === 'save' && <p role="alert" className={errorText}>{error.message}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className={btnPrimary}>
          {editing ? copy.form.save : copy.form.add}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className={btnSecondary}>
            {copy.form.cancel}
          </button>
        )}
      </div>
    </form>
  )
}
