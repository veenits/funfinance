export interface UndoBuffer<T> {
  push(item: T): void
  pending(): T | null
  /** Take the pending item back (the Undo action). Null when the window has closed. */
  take(): T | null
  clear(): void
}

/**
 * Item 5: one pending delete at a time. A new push replaces the old one (that
 * delete simply stands); `timeoutMs` after the last push the window closes and
 * onExpire fires with the item that can no longer be undone.
 */
export function createUndoBuffer<T>(timeoutMs: number, onExpire?: (item: T) => void): UndoBuffer<T> {
  let item: T | null = null
  let timer: ReturnType<typeof setTimeout> | null = null

  const stop = () => {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
  }

  return {
    push(next: T) {
      stop()
      item = next
      timer = setTimeout(() => {
        timer = null
        const expired = item
        item = null
        if (expired !== null) onExpire?.(expired)
      }, timeoutMs)
    },
    pending: () => item,
    take() {
      stop()
      const taken = item
      item = null
      return taken
    },
    clear() {
      stop()
      item = null
    },
  }
}
