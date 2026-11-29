import { useSyncExternalStore } from 'react'

const QUERY = '(max-width: 399.98px)'

function subscribe(cb: () => void) {
  const mq = window.matchMedia(QUERY)
  mq.addEventListener('change', cb)
  return () => mq.removeEventListener('change', cb)
}

/** True under 400 px wide, where day cells may drop the cents (the colour never does). */
export function useCompact(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => false)
}
