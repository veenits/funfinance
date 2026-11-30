// @vitest-environment jsdom
/**
 * Builder unit tests for item 11 ("Return to today") — branch item-11-return-to-today.
 * Covers the six PM acceptance checks against the real rendered DOM (jsdom + react-dom).
 */
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { CalendarGrid } from '../../src/components/CalendarGrid'
import { MonthNav } from '../../src/components/MonthNav'
import { addMonths, computeMonth, monthKeyOf, todayIso } from '../../src/domain'
import type { MonthKey } from '../../src/domain'
import { copy } from '../../src/copy'

// jsdom has no layout engine and no matchMedia; useCompact only needs a stable, inert stand-in.
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
if (!window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList
}

const TODAY = todayIso(new Date())
const MK: MonthKey = monthKeyOf(TODAY)
const OTHER_MK: MonthKey = addMonths(MK, 1)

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

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

describe('item 11: calendar grid today marker', () => {
  it('on the current month, only today has aria-current="date" with "today" in its name, and a teal ring', () => {
    const view = computeMonth([], MK, TODAY)
    mount(<CalendarGrid view={view} today={TODAY} selected={null} onSelect={() => {}} />)
    const current = container.querySelectorAll('[aria-current="date"]')
    expect(current).toHaveLength(1)
    const todayBtn = current[0] as HTMLElement
    expect(todayBtn.getAttribute('aria-label')?.toLowerCase()).toContain('today')
    expect(todayBtn.className).toContain('ring-teal-700')
    expect(todayBtn.className).not.toContain('ring-stone-800')

    const allButtons = container.querySelectorAll('button[data-date]')
    for (const b of allButtons) {
      if (b !== todayBtn) expect(b.getAttribute('aria-current')).toBeNull()
    }
  })

  it('a selected day that is not today keeps the stone ring, not teal', () => {
    const view = computeMonth([], MK, TODAY)
    const otherDate = view.days.find((d) => d.date !== TODAY && d.state !== 'future')?.date ?? view.days[0].date
    mount(<CalendarGrid view={view} today={TODAY} selected={otherDate} onSelect={() => {}} />)
    const selectedBtn = container.querySelector(`[data-date="${otherDate}"]`) as HTMLElement
    expect(selectedBtn.className).toContain('ring-stone-800')
    expect(selectedBtn.className).not.toContain('ring-teal-700')
    expect(selectedBtn.getAttribute('aria-current')).toBeNull()
  })

  it('when today itself is selected, aria-current and aria-pressed=true are both set, and only the stone ring shows', () => {
    const view = computeMonth([], MK, TODAY)
    mount(<CalendarGrid view={view} today={TODAY} selected={TODAY} onSelect={() => {}} />)
    const todayBtn = container.querySelector(`[data-date="${TODAY}"]`) as HTMLElement
    expect(todayBtn.getAttribute('aria-current')).toBe('date')
    expect(todayBtn.getAttribute('aria-pressed')).toBe('true')
    expect(todayBtn.className).toContain('ring-stone-800')
    expect(todayBtn.className).not.toContain('ring-teal-700')
  })

  it('on another month, no cell has aria-current="date"', () => {
    const view = computeMonth([], OTHER_MK, TODAY)
    mount(<CalendarGrid view={view} today={TODAY} selected={null} onSelect={() => {}} />)
    expect(container.querySelectorAll('[aria-current="date"]')).toHaveLength(0)
  })
})

describe('item 11: month nav today control', () => {
  it('on the current month shows static "Today" text, not a button, and no "Go to today" control', () => {
    mount(
      <MonthNav
        label="Current Month"
        isCurrentMonth
        onPrevious={() => {}}
        onNext={() => {}}
        onToday={() => {}}
      />,
    )
    expect(container.textContent).toContain(copy.todayMarker)
    const todayText = Array.from(container.querySelectorAll('*')).find(
      (el) => el.textContent === copy.todayMarker,
    )
    expect(todayText?.tagName).not.toBe('BUTTON')
    expect(container.querySelector(`button[aria-label="${copy.nav.today}"]`)).toBeNull()
  })

  it('on another month shows a "Go to today" button at least 44x44 CSS px, without the static Today text', () => {
    mount(
      <MonthNav
        label="Other Month"
        isCurrentMonth={false}
        onPrevious={() => {}}
        onNext={() => {}}
        onToday={() => {}}
      />,
    )
    const btn = container.querySelector(`button[aria-label="${copy.nav.today}"]`) as HTMLButtonElement
    expect(btn).not.toBeNull()
    expect(btn.className).toContain('min-h-[44px]')
    expect(btn.className).toContain('min-w-[44px]')
    const staticToday = Array.from(container.querySelectorAll('span')).find(
      (el) => el.textContent === copy.todayMarker,
    )
    expect(staticToday).toBeUndefined()
  })

  it('activating "Go to today" invokes onToday', () => {
    let called = 0
    mount(
      <MonthNav
        label="Other Month"
        isCurrentMonth={false}
        onPrevious={() => {}}
        onNext={() => {}}
        onToday={() => {
          called += 1
        }}
      />,
    )
    const btn = container.querySelector(`button[aria-label="${copy.nav.today}"]`) as HTMLButtonElement
    act(() => btn.click())
    expect(called).toBe(1)
  })

  it('Previous and Next keep their accessible names and still fire their handlers', () => {
    let prev = 0
    let next = 0
    mount(
      <MonthNav
        label="Any Month"
        isCurrentMonth
        onPrevious={() => {
          prev += 1
        }}
        onNext={() => {
          next += 1
        }}
        onToday={() => {}}
      />,
    )
    const prevBtn = container.querySelector(`button[aria-label="${copy.nav.previous}"]`) as HTMLButtonElement
    const nextBtn = container.querySelector(`button[aria-label="${copy.nav.next}"]`) as HTMLButtonElement
    expect(prevBtn).not.toBeNull()
    expect(nextBtn).not.toBeNull()
    act(() => prevBtn.click())
    act(() => nextBtn.click())
    expect(prev).toBe(1)
    expect(next).toBe(1)
  })
})
