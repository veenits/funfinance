import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createUndoBuffer } from '../../src/lib/undoBuffer'

describe('undoBuffer (item 5)', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('holds the pushed item until it is taken', () => {
    const b = createUndoBuffer<string>(5000)
    expect(b.pending()).toBeNull()
    b.push('a')
    expect(b.pending()).toBe('a')
    expect(b.take()).toBe('a')
    expect(b.pending()).toBeNull()
    expect(b.take()).toBeNull()
  })

  it('expires after the timeout and reports what can no longer be undone', () => {
    const expired: string[] = []
    const b = createUndoBuffer<string>(5000, (item) => expired.push(item))
    b.push('a')
    vi.advanceTimersByTime(4999)
    expect(b.pending()).toBe('a')
    vi.advanceTimersByTime(1)
    expect(b.pending()).toBeNull()
    expect(expired).toEqual(['a'])
    expect(b.take()).toBeNull()
  })

  it('a take stops the clock — nothing expires afterwards', () => {
    const expired: string[] = []
    const b = createUndoBuffer<string>(5000, (item) => expired.push(item))
    b.push('a')
    expect(b.take()).toBe('a')
    vi.advanceTimersByTime(10000)
    expect(expired).toEqual([])
  })

  it('a newer push replaces the older one and restarts the window', () => {
    const expired: string[] = []
    const b = createUndoBuffer<string>(5000, (item) => expired.push(item))
    b.push('a')
    vi.advanceTimersByTime(4000)
    b.push('b')
    expect(b.pending()).toBe('b')
    vi.advanceTimersByTime(5000)
    expect(expired).toEqual(['b'])
    expect(b.pending()).toBeNull()
  })

  it('clear drops the pending item silently', () => {
    const expired: string[] = []
    const b = createUndoBuffer<string>(5000, (item) => expired.push(item))
    b.push('a')
    b.clear()
    expect(b.pending()).toBeNull()
    vi.advanceTimersByTime(10000)
    expect(expired).toEqual([])
  })
})
