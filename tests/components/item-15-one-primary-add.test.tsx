// @vitest-environment jsdom
import { act, useState, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { QuickAddSheet } from '../../src/components/QuickAddSheet'
import { TransactionForm } from '../../src/components/TransactionForm'
import { WhereItWent } from '../../src/components/WhereItWent'
import { copy } from '../../src/copy'
import type { CategorySpendRow, TransactionInput, ValidationResult } from '../../src/domain'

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

function Demo() {
  const [rows, setRows] = useState<CategorySpendRow[]>([])
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const submit = async (input: TransactionInput): Promise<ValidationResult> => {
    if (input.category === 'food' && input.amount === '5') {
      setRows([{ category: 'food', label: 'Food', amountCents: 500, sharePercent: 100 }])
    }
    return { ok: true, value: { amountCents: 500, category: 'food', date: TODAY } }
  }
  return (
    <>
      <WhereItWent
        rows={rows}
        isCurrentMonth
        onFirstSpend={() => setSheetOpen(true)}
        onAdvancedEntry={() => setAdvancedOpen(true)}
      />
      <button type="button" aria-label={copy.quickAdd.open} onClick={() => setSheetOpen(true)}>+</button>
      {advancedOpen && (
        <section id="advanced-entry">
          <h2>{copy.form.advancedTitle}</h2>
          <TransactionForm today={TODAY} onSubmit={submit} />
        </section>
      )}
      {sheetOpen && <QuickAddSheet today={TODAY} onSubmit={submit} onClose={() => setSheetOpen(false)} />}
    </>
  )
}

describe('item 15: one primary add path', () => {
  it('keeps advanced entry secondary while preserving quick-add and item 14 behavior', async () => {
    mount(<Demo />)
    const addTransaction = () => Array.from(container.querySelectorAll('button')).find((button) => button.textContent === copy.form.addTitle) as HTMLButtonElement
    expect(container.querySelector(`#advanced-entry`)).toBeNull()

    act(() => addTransaction().click())
    expect(container.querySelector('#advanced-entry h2')?.textContent).toBe(copy.form.advancedTitle)
    expect(container.querySelector('#add-amount')).not.toBeNull()
    expect(container.querySelector('#add-category')).not.toBeNull()
    expect(container.querySelector('#add-date')).not.toBeNull()

    act(() => (container.querySelector(`button[aria-label="${copy.quickAdd.open}"]`) as HTMLButtonElement).click())
    expect(container.querySelector('[role="dialog"]')?.getAttribute('aria-label')).toBe(copy.quickAdd.title)
    expect(document.activeElement).toBe(container.querySelector('#quick-amount'))

    const amount = container.querySelector('#quick-amount') as HTMLInputElement
    const food = Array.from(container.querySelectorAll('[role="dialog"] button')).find((button) => button.textContent === 'Food') as HTMLButtonElement
    const setInputValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
    act(() => {
      food.click()
      setInputValue?.call(amount, '5')
      amount.dispatchEvent(new Event('input', { bubbles: true }))
      amount.dispatchEvent(new Event('change', { bubbles: true }))
    })
    await act(async () => {
      ;(container.querySelector('form[aria-label="Add to today"]') as HTMLFormElement).requestSubmit()
    })
    expect(container.textContent).toContain('Food')
    expect(container.textContent).toContain('$5.00 (100%)')
    expect(container.querySelector('[role="dialog"]')).toBeNull()
    expect(addTransaction()).not.toBeUndefined()
  })

  it('keeps the item 14 first-spend opener wired to the same focused sheet', () => {
    mount(<Demo />)
    const firstSpend = Array.from(container.querySelectorAll('button')).find((button) => button.textContent === copy.whereItWent.firstSpend) as HTMLButtonElement
    act(() => firstSpend.click())
    expect(container.querySelector('[role="dialog"]')?.getAttribute('aria-label')).toBe(copy.quickAdd.title)
    expect(document.activeElement).toBe(container.querySelector('#quick-amount'))
  })
})
