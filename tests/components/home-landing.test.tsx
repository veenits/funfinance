// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { HomeLanding } from '../../src/components/HomeLanding'
import { copy } from '../../src/copy'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let container: HTMLDivElement
let root: Root

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

function mount() {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  act(() => root.render(<HomeLanding onSignIn={() => {}} onUseLocal={() => {}} />))
}

describe('signed-out home landing', () => {
  it('shows the sign-in landing page instead of calendar content', () => {
    mount()
    expect(container.textContent).toContain(copy.landing.title)
    expect(container.textContent).toContain(copy.landing.signIn)
    expect(container.textContent).not.toContain(copy.nav.previous)
    expect(container.querySelector('h1')).not.toBeNull()
  })

  it('uses the sign-in callback from both primary actions', () => {
    let calls = 0
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    act(() => root.render(<HomeLanding onSignIn={() => { calls += 1 }} onUseLocal={() => { calls += 10 }} />))
    const buttons = Array.from(container.querySelectorAll('button'))
    expect(buttons).toHaveLength(3)
    act(() => buttons.forEach((button) => button.click()))
    expect(calls).toBe(12)
  })
})
