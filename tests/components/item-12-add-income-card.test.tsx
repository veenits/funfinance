// @vitest-environment jsdom
/**
 * Builder unit tests for item 12 ("Add income from the first-run card") — branch item-12-add-income-card-v2.
 * Covers the card's own markup and the TransactionForm preset-focus contract it drives.
 */
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { IncomeCard } from '../../src/components/IncomeCard'
import { TransactionForm } from '../../src/components/TransactionForm'
import { copy } from '../../src/copy'
import { todayIso } from '../../src/domain'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const TODAY = todayIso(new Date())

let container: HTMLDivElement
let root: Root

function mount(el: React.ReactElement) {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  act(() => {
    root.render(el)
  })
}

function rerender(el: React.ReactElement) {
  act(() => {
    root.render(el)
  })
}

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

describe('item 12: income card', () => {
  it('shows the prompt sentence, the second line, and the Add income button', () => {
    mount(<IncomeCard onAddIncome={() => {}} />)
    expect(container.textContent).toContain(copy.incomePrompt)
    expect(container.textContent).toContain(copy.incomePromptDetail)
    const btn = Array.from(container.querySelectorAll('button')).find((b) => b.textContent === copy.addIncome)
    expect(btn).not.toBeUndefined()
  })

  it('activating Add income calls onAddIncome', () => {
    let called = 0
    mount(<IncomeCard onAddIncome={() => (called += 1)} />)
    const btn = Array.from(container.querySelectorAll('button')).find((b) => b.textContent === copy.addIncome) as HTMLButtonElement
    act(() => btn.click())
    expect(called).toBe(1)
  })
})

describe('item 12: TransactionForm preset-focus contract', () => {
  it('with no presetRequest, category stays at its own default and nothing is forced', () => {
    mount(<TransactionForm today={TODAY} onSubmit={async () => ({ ok: true, value: { id: '1', amountCents: 0, category: 'food', date: TODAY } } as never)} />)
    const select = container.querySelector('#add-category') as HTMLSelectElement
    expect(select.value).not.toBe('')
  })

  it('bumping presetRequest with presetCategory="pay" preselects Pay and focuses #add-amount', () => {
    const submit = async () => ({ ok: true, value: { id: '1', amountCents: 0, category: 'pay', date: TODAY } } as never)
    mount(<TransactionForm today={TODAY} onSubmit={submit} presetRequest={undefined} presetCategory="pay" />)
    const amount = container.querySelector('#add-amount') as HTMLInputElement
    const select = container.querySelector('#add-category') as HTMLSelectElement
    expect(document.activeElement).not.toBe(amount)

    rerender(<TransactionForm today={TODAY} onSubmit={submit} presetRequest={1} presetCategory="pay" />)
    expect(select.value).toBe('pay')
    expect(document.activeElement).toBe(amount)
  })

  it('a second bump re-focuses even if the user had changed category or moved focus away', () => {
    const submit = async () => ({ ok: true, value: { id: '1', amountCents: 0, category: 'pay', date: TODAY } } as never)
    mount(<TransactionForm today={TODAY} onSubmit={submit} presetRequest={1} presetCategory="pay" />)
    const amount = container.querySelector('#add-amount') as HTMLInputElement
    const select = container.querySelector('#add-category') as HTMLSelectElement
    act(() => {
      select.value = 'food'
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })
    amount.blur()
    expect(select.value).toBe('food')

    rerender(<TransactionForm today={TODAY} onSubmit={submit} presetRequest={2} presetCategory="pay" />)
    expect(select.value).toBe('pay')
    expect(document.activeElement).toBe(amount)
  })
})
