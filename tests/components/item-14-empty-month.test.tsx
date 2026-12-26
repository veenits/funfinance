// @vitest-environment jsdom
import { act, useState, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { QuickAddSheet } from '../../src/components/QuickAddSheet'
import { WhereItWent } from '../../src/components/WhereItWent'
import { copy } from '../../src/copy'
import type { CategorySpendRow, ValidationResult } from '../../src/domain'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const TODAY = '2026-12-25'
let container: HTMLDivElement
let root: Root

function mount(el: ReactElement) {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  act(() => root.render(el))
}

afterEach(() => {
  act(() => root?.unmount())
  container?.remove()
})

function EmptyMonthDemo({ isCurrentMonth }: { isCurrentMonth: boolean }) {
  const [rows, setRows] = useState<CategorySpendRow[]>([])
  const [open, setOpen] = useState(false)
  const submit = async (): Promise<ValidationResult> => {
    setRows([{ category: 'food', label: 'Food', amountCents: 500, sharePercent: 100 }])
    return { ok: true, value: { amountCents: 500, category: 'food', date: TODAY } }
  }
  return (
    <>
      <WhereItWent rows={rows} isCurrentMonth={isCurrentMonth} onFirstSpend={() => setOpen(true)} />
      <button type="button" aria-label={copy.quickAdd.open} onClick={() => setOpen(true)}>+</button>
      {open && <QuickAddSheet today={TODAY} onSubmit={submit} onClose={() => setOpen(false)} />}
    </>
  )
}

describe('item 14: empty month first-spend prompt', () => {
  it('covers current, past, opening/focus, saving, and the persistent Add to today action', async () => {
    mount(<EmptyMonthDemo isCurrentMonth />)
    expect(container.textContent).toContain(copy.whereItWent.title)
    expect(container.textContent).toContain(copy.whereItWent.empty)
    const firstSpend = Array.from(container.querySelectorAll('button')).find((button) => button.textContent === copy.whereItWent.firstSpend)
    expect(firstSpend).not.toBeUndefined()
    expect(container.querySelector(`button[aria-label="${copy.quickAdd.open}"]`)).not.toBeNull()

    act(() => (firstSpend as HTMLButtonElement).click())
    expect(container.textContent).toContain(copy.quickAdd.title)
    expect(document.activeElement).toBe(container.querySelector('#quick-amount'))

    const amount = container.querySelector('#quick-amount') as HTMLInputElement
    act(() => {
      amount.value = '5'
      amount.dispatchEvent(new Event('input', { bubbles: true }))
      amount.dispatchEvent(new Event('change', { bubbles: true }))
    })
    await act(async () => {
      ;(container.querySelector('form[aria-label="Add to today"]') as HTMLFormElement).requestSubmit()
    })
    expect(container.textContent).toContain('Food')
    expect(container.textContent).toContain('$5.00 (100%)')
    expect(container.textContent).not.toContain(copy.whereItWent.firstSpend)
    expect(container.querySelector(`button[aria-label="${copy.quickAdd.open}"]`)).not.toBeNull()

    act(() => root.render(<EmptyMonthDemo key="past-month" isCurrentMonth={false} />))
    expect(container.textContent).toContain(copy.whereItWent.empty)
    expect(container.textContent).not.toContain(copy.whereItWent.firstSpend)
    expect(container.querySelector(`button[aria-label="${copy.quickAdd.open}"]`)).not.toBeNull()
  })
})
