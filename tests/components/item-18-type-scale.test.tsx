// @vitest-environment jsdom
/** Item 18: the header hierarchy keeps the today line largest. */
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { MonthLeftLine } from '../../src/components/MonthLeftLine'
import { PerDayHeader } from '../../src/components/PerDayHeader'
import { TodayLine } from '../../src/components/TodayLine'
import { computeMonth, computeRemainder } from '../../src/domain'
import { tx } from '../fixtures/base'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const TODAY = '2026-12-06'
const view = computeMonth([tx('2026-12-01', 'Pay', 900)], '2026-12', TODAY)
const remainder = computeRemainder(view.earnedCents, view.spentCents, view.daysInMonth, 6)

let container: HTMLDivElement
let root: Root

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

describe('item 18: header type scale', () => {
  it('renders the today, month-left, and per-day figures in descending size classes', () => {
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    act(() => {
      root.render(
        <>
          <TodayLine view={view} />
          {remainder && <MonthLeftLine remainder={remainder} />}
          <PerDayHeader view={view} />
        </>,
      )
    })

    expect(container.querySelector('[data-testid="today-line"]')?.className).toContain('text-xl')
    expect(container.querySelector('[data-testid="month-left-line"]')?.className).toContain('text-base')
    for (const id of ['earned-per-day', 'spent-per-day', 'net-per-day']) {
      expect(container.querySelector(`[data-testid="${id}"]`)?.className).toContain('text-sm')
      expect(container.querySelector(`[data-testid="${id}"]`)?.className).not.toContain('text-lg')
    }
  })
})
