import { formatSigned, spokenSigned } from '../domain'
import type { DayCell, DayState, MonthView } from '../domain'
import { copy } from '../copy'
import { useCompact } from '../lib/useCompact'
import { readStoredCurrency } from '../domain/currency'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

const STYLE: Record<Exclude<DayState, 'future'>, string> = {
  green: 'border-emerald-300 bg-emerald-100 text-emerald-950 hover:bg-emerald-200',
  red: 'border-rose-300 bg-rose-100 text-rose-950 hover:bg-rose-200',
  neutral: 'border-stone-300 bg-stone-100 text-stone-800 hover:bg-stone-200',
}

/** Upcoming days keep the dashed stone frame. The amount carries the colour. */
const FUTURE_FRAME = 'border-dashed border-stone-200 bg-stone-50 text-stone-600'

function futureAmountClass(cents: number): string {
  if (cents > 0) return 'text-emerald-800'
  if (cents < 0) return 'text-rose-800'
  return 'text-stone-700'
}

function frameFor(state: DayState): string {
  if (state === 'future') return FUTURE_FRAME
  return STYLE[state]
}

function DayButton({
  cell,
  today,
  selected,
  compact,
  allowanceSource,
  onSelect,
}: {
  cell: DayCell
  today: string
  selected: boolean
  compact: boolean
  allowanceSource: MonthView['allowanceSource']
  onSelect: (date: string) => void
}) {
  const [y, m] = cell.date.split('-').map(Number)
  const dayName = `${MONTHS[m - 1]} ${cell.day}`
  const future = cell.state === 'future'
  const noAllowance = allowanceSource === 'none'
  const isToday = cell.date === today
  const cents = cell.valueCents ?? 0
  const unset = noAllowance && !future && cents === 0
  const spoken = noAllowance && future ? copy.legend.none : unset ? copy.legend.none : spokenSigned(cents, readStoredCurrency())
  const amount = noAllowance && future ? '' : unset ? '—' : formatSigned(cents, { compact, currency: readStoredCurrency() })
  const label = future
    ? `${dayName}, ${copy.futureDay}, ${spoken}`
    : isToday
      ? `${dayName}, today, ${spoken}`
      : `${dayName}, ${spoken}`
  void y
  return (
    <button
      type="button"
      disabled={future}
      aria-label={label}
      aria-pressed={future ? undefined : selected}
      aria-current={isToday ? 'date' : undefined}
      data-date={cell.date}
      data-state={cell.state}
      onClick={() => onSelect(cell.date)}
      className={`flex aspect-square min-h-12 flex-col items-center justify-between rounded-lg border p-1 text-xs transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 sm:min-h-16 sm:rounded-xl sm:p-1.5 sm:text-sm ${frameFor(cell.state)} ${
        selected ? 'ring-2 ring-stone-800 ring-offset-1' : isToday ? 'ring-2 ring-teal-700 ring-offset-1' : ''
      } ${future ? 'cursor-default disabled:opacity-100' : 'cursor-pointer'}`}
    >
      <span className="font-semibold">{cell.day}</span>
      <span className={`whitespace-nowrap font-medium tabular-nums ${future ? futureAmountClass(cents) : ''}`} data-testid="day-value">
        {amount}
      </span>
    </button>
  )
}

export function CalendarGrid({
  view,
  today,
  selected,
  onSelect,
}: {
  view: MonthView
  today: string
  selected: string | null
  onSelect: (date: string) => void
}) {
  const compact = useCompact()
  return (
    <div role="group" aria-label={copy.calendarLabel}>
      <div className="mb-1 grid grid-cols-7 gap-1 text-center text-xs font-medium text-stone-600 sm:gap-1.5">
        {copy.weekdays.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5" data-testid="calendar-grid">
        {Array.from({ length: view.firstWeekday }, (_, i) => (
          <span key={`blank-${i}`} aria-hidden="true" />
        ))}
        {view.days.map((cell) => (
          <DayButton
            key={cell.date}
            cell={cell}
            today={today}
            selected={selected === cell.date}
            compact={compact}
            allowanceSource={view.allowanceSource}
            onSelect={onSelect}
          />
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-700" aria-label="Colour key">
        <li className="flex items-center gap-1.5"><i className="size-3 rounded border border-emerald-300 bg-emerald-100" />+ {copy.legend.green}</li>
        <li className="flex items-center gap-1.5"><i className="size-3 rounded border border-rose-300 bg-rose-100" />− {copy.legend.red}</li>
        <li className="flex items-center gap-1.5"><i className="size-3 rounded border border-stone-300 bg-stone-100" />{view.allowanceSource === 'none' ? `— ${copy.legend.none}` : `$0.00 ${copy.legend.neutral}`}</li>
        <li className="flex items-center gap-1.5"><i className="size-3 rounded border border-dashed border-stone-200 bg-stone-50" />{copy.legend.ahead}</li>
      </ul>
    </div>
  )
}
