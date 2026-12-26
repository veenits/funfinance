// @vitest-environment jsdom
import { act, useRef, useState, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { QuickAddSheet } from '../../src/components/QuickAddSheet'
import { copy } from '../../src/copy'
import type { ValidationResult } from '../../src/domain'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
window.requestAnimationFrame = (callback) => {
  callback(0)
  return 0
}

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
  const [open, setOpen] = useState(false)
  const openerRef = useRef<HTMLButtonElement>(null)
  const submit = async (): Promise<ValidationResult> => ({ ok: true, value: { amountCents: 500, category: 'food', date: TODAY } })
  const close = () => {
    setOpen(false)
    requestAnimationFrame(() => openerRef.current?.focus())
  }
  return (
    <>
      <header inert={open ? true : undefined}>Header <button type="button">Month previous</button></header>
      <main inert={open ? true : undefined}>Main <input id="add-amount" /></main>
      <footer inert={open ? true : undefined}>Footer</footer>
      <button ref={openerRef} type="button" aria-label={copy.quickAdd.open} onClick={() => setOpen(true)}>+</button>
      {open && <QuickAddSheet today={TODAY} onSubmit={submit} onClose={close} />}
    </>
  )
}

describe('item 16: quick-add is one contained dialog', () => {
  it('autofocuses, traps focus, makes the page inert, and restores opener focus on close', () => {
    mount(<Demo />)
    const opener = container.querySelector(`button[aria-label="${copy.quickAdd.open}"]`) as HTMLButtonElement
    act(() => opener.click())

    const dialog = container.querySelector('[role="dialog"]') as HTMLElement
    expect(document.activeElement).toBe(container.querySelector('#quick-amount'))
    expect(container.querySelectorAll('button').length).toBeGreaterThan(1)
    expect(Array.from(dialog.querySelectorAll('button')).filter((button) => button.textContent === copy.quickAdd.close)).toHaveLength(1)
    expect(dialog.querySelector('div[aria-hidden="true"]')).not.toBeInstanceOf(HTMLButtonElement)
    expect(dialog.querySelector('.pp-sheet')).not.toBeNull()
    expect(dialog.querySelector('.pp-sheet')?.className).toContain('max-h-[100dvh]')
    expect(container.querySelector('header')?.hasAttribute('inert')).toBe(true)
    expect(container.querySelector('main')?.hasAttribute('inert')).toBe(true)
    expect(container.querySelector('footer')?.hasAttribute('inert')).toBe(true)

    const focusable = Array.from(dialog.querySelectorAll<HTMLElement>('button, input')).filter((element) => !element.hasAttribute('disabled'))
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    act(() => {
      last.focus()
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }))
    })
    expect(dialog.contains(document.activeElement)).toBe(true)
    expect(document.activeElement).toBe(first)
    act(() => {
      first.focus()
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }))
    })
    expect(document.activeElement).toBe(last)

    act(() => (dialog.querySelector('[aria-hidden="true"]') as HTMLElement).click())
    expect(container.querySelector('[role="dialog"]')).toBeNull()
    expect(document.activeElement).toBe(opener)

    act(() => opener.click())
    act(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })) )
    expect(container.querySelector('[role="dialog"]')).toBeNull()
    expect(document.activeElement).toBe(opener)
  })
})
