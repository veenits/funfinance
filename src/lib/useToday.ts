import { useEffect, useState } from 'react'
import { todayIso } from '../domain'
import type { IsoDate } from '../domain'

/** Local today; refreshes at local midnight and when the tab becomes visible again. */
export function useToday(): IsoDate {
  const [today, setToday] = useState(() => todayIso(new Date()))

  useEffect(() => {
    const refresh = () => setToday(todayIso(new Date()))
    let timer: ReturnType<typeof setTimeout>
    const schedule = () => {
      const now = new Date()
      const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1)
      timer = setTimeout(() => {
        refresh()
        schedule()
      }, next.getTime() - now.getTime())
    }
    schedule()
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  return today
}
