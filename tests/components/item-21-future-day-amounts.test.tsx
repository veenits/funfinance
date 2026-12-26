// @vitest-environment jsdom
/**
 * Item 21: every day of the current month shows the daily allowance, including days after today.
 * A future day stays closed: disabled, dashed frame, no add path.
 */
import { act, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { CalendarGrid } from '../../src/components/CalendarGrid'
import { computeMonth, spokenSigned } from '../../src/domain'
import { copy } from '../../src/copy'
import { tx } from '../fixtures/base'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

function installMatchMedia(compact: boolean) {
  window.matchMedia = (query: string) =>
    ({
      matches: compact && query.includes('max-width'),
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList
}

installMatchMedia(false)

const TODAY = '2026-12-06'
const view = computeMonth([tx('2026-12-01', 'Pay', 400_000)], '2026-12', TODAY)

let container: HTMLDivElement
let root: Root

function mount(el: ReactElement) {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  act(() => {
    root.render(el)
  })
}

afterEach(() => {
  act(() => root?.unmount())
  container?.remove()
  installMatchMedia(false)
})

function dayButton(day: number): HTMLButtonElement {
  const iso = `2026-12-${String(day).padStart(2, '0')}`
  const button = container.querySelector(`[data-date="${iso}"]`)
  if (!(button instanceof HTMLButtonElement)) throw new Error(`missing day ${day}`)
  return button
}

describe('item 21: upcoming days show the allowance and do not open', () => {
  it('days 1 through 31 each show +$12,903.23, and days after today stay closed', () => {
    const picks: string[] = []
    mount(<CalendarGrid view={view} today={TODAY} selected={null} onSelect={(d) => picks.push(d)} />)

    for (let day = 1; day <= 31; day++) {
      const button = dayButton(day)
      const value = button.querySelector('[data-testid="day-value"]')
      expect(value?.textContent).toBe('+$12,903.23')
      if (day <= 6) {
        expect(button.disabled).toBe(false)
        expect(button.getAttribute('data-state')).toBe('green')
      } else {
        expect(button.disabled).toBe(true)
        expect(button.getAttribute('data-state')).toBe('future')
        expect(button.className).toContain('border-dashed')
        expect(button.className).toContain('border-stone-200')
        expect(value?.className).toContain('text-emerald-800')
        expect(button.getAttribute('aria-label')).toBe(
          `December ${day}, not yet, ${spokenSigned(1_290_323)}`,
        )
        button.click()
      }
    }
    expect(picks).toEqual([])
    expect(container.textContent).not.toContain('$15,384.62')
    expect(container.textContent).toContain('Still ahead')
  })

  it('under 400px the same days drop cents and stay closed', () => {
    installMatchMedia(true)
    mount(<CalendarGrid view={view} today={TODAY} selected={null} onSelect={() => {}} />)
    expect(dayButton(7).querySelector('[data-testid="day-value"]')?.textContent).toBe('+$12,903')
    expect(dayButton(6).querySelector('[data-testid="day-value"]')?.textContent).toBe('+$12,903')
    expect(dayButton(7).disabled).toBe(true)
  })

  it('a future day with no allowance stays blank and closed', () => {
    const empty = computeMonth([], '2026-12', TODAY)
    mount(<CalendarGrid view={empty} today={TODAY} selected={null} onSelect={() => {}} />)
    const button = dayButton(7)
    const value = button.querySelector('[data-testid="day-value"]')
    expect(value?.textContent).toBe('')
    expect(value?.className).toContain('text-stone-700')
    expect(button.disabled).toBe(true)
    expect(button.getAttribute('aria-label')).toContain(copy.legend.none)
  })

  it('an elapsed spend day still shows allowance minus that spend', () => {
    const spent = computeMonth(
      [tx('2026-12-01', 'Pay', 400_000), tx('2026-12-03', 'Food', 100)],
      '2026-12',
      TODAY,
    )
    mount(<CalendarGrid view={spent} today={TODAY} selected={null} onSelect={() => {}} />)
    expect(dayButton(3).querySelector('[data-testid="day-value"]')?.textContent).toBe('+$12,803.23')
    expect(dayButton(3).getAttribute('data-state')).toBe('green')
    expect(dayButton(3).disabled).toBe(false)
  })
})

describe('item 13: no-allowance days tell the truth', () => {
  it('covers empty elapsed days, spend, future days, past months, estimates, and the key', () => {
    const empty = computeMonth([], '2026-12', TODAY)
    mount(<CalendarGrid view={empty} today={TODAY} selected={null} onSelect={() => {}} />)
    expect(dayButton(3).querySelector('[data-testid="day-value"]')?.textContent).toBe('—')
    expect(dayButton(3).getAttribute('aria-label')).toContain(copy.legend.none)
    expect(dayButton(7).querySelector('[data-testid="day-value"]')?.textContent).toBe('')
    expect(container.textContent).toContain(`— ${copy.legend.none}`)
    expect(container.textContent).not.toContain('$0.00 Right on it')

    const spent = computeMonth([tx('2026-12-03', 'Food', 5)], '2026-12', TODAY)
    act(() => root.render(<CalendarGrid view={spent} today={TODAY} selected={null} onSelect={() => {}} />))
    expect(dayButton(3).querySelector('[data-testid="day-value"]')?.textContent).toBe('−$5.00')
    expect(dayButton(3).getAttribute('data-state')).toBe('neutral')

    const estimate = computeMonth([], '2026-12', TODAY, 30_000)
    act(() => root.render(<CalendarGrid view={estimate} today={TODAY} selected={null} onSelect={() => {}} />))
    expect(dayButton(3).querySelector('[data-testid="day-value"]')?.textContent).toBe('+$9.68')
    expect(container.textContent).toContain('$0.00 Right on it')
    expect(container.textContent).not.toContain(copy.legend.none)

    const past = computeMonth([], '2026-11', TODAY)
    act(() => root.render(<CalendarGrid view={past} today={TODAY} selected={null} onSelect={() => {}} />))
    expect(container.querySelector('[data-date="2026-11-03"] [data-testid="day-value"]')?.textContent).toBe('$0.00')
    expect(container.textContent).toContain('$0.00 Right on it')
  })
})
