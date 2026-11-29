import { describe, expect, it } from 'vitest'
import { readLastSpendCategory, rememberLastSpendCategory } from '../../src/lib/lastSpendCategory'

function fakeStore(initial: Record<string, string> = {}) {
  const map = new Map<string, string>(Object.entries(initial))
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
  }
}

describe('item 3 — last spend category', () => {
  it('defaults to Food on a fresh device', () => {
    expect(readLastSpendCategory(fakeStore())).toBe('food')
  })
  it('remembers the last spend category', () => {
    const store = fakeStore()
    rememberLastSpendCategory('groceries', store)
    expect(readLastSpendCategory(store)).toBe('groceries')
  })
  it('an income save never replaces the stored spend pick', () => {
    const store = fakeStore()
    rememberLastSpendCategory('fun', store)
    rememberLastSpendCategory('pay', store)
    expect(readLastSpendCategory(store)).toBe('fun')
  })
  it('a first save that is income leaves the default at Food', () => {
    const store = fakeStore()
    rememberLastSpendCategory('pay', store)
    expect(readLastSpendCategory(store)).toBe('food')
  })
  it('ignores stored values that are not spend categories', () => {
    expect(readLastSpendCategory(fakeStore({ 'funfinance.lastSpendCategory': 'pay' }))).toBe('food')
    expect(readLastSpendCategory(fakeStore({ 'funfinance.lastSpendCategory': 'not-a-category' }))).toBe('food')
    expect(readLastSpendCategory(fakeStore({ 'funfinance.lastSpendCategory': '' }))).toBe('food')
  })
})
