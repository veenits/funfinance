import { copy } from '../copy'
import { btnPrimary, btnSecondary, card, focusRing, muted } from './ui'

const DAY_TONE = {
  under: 'border-emerald-300 bg-emerald-100 text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-100',
  over: 'border-rose-300 bg-rose-100 text-rose-950 dark:border-rose-700 dark:bg-rose-950 dark:text-rose-100',
  ahead: 'border-dashed border-stone-300 bg-stone-50 text-stone-600 dark:border-stone-600 dark:bg-stone-900 dark:text-stone-400',
} as const

export function HomeLanding({ onSignIn, onUseLocal }: { onSignIn: () => void; onUseLocal: () => void }) {
  const preview = copy.landing.preview
  return (
    <main className="min-h-screen overflow-hidden text-stone-900 dark:text-stone-100">
      <div className="relative mx-auto max-w-[63rem] px-4 py-4 sm:py-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-48 h-[34rem] w-[34rem] rounded-full bg-teal-200/50 blur-3xl dark:bg-teal-900/30" />
        <header className="relative flex items-center justify-between gap-3">
          <a href="/" aria-label={copy.appName} className={`flex min-h-11 items-center gap-3 rounded-full ${focusRing}`}>
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-stone-900 text-xl font-semibold text-white shadow-sm dark:bg-stone-100 dark:text-stone-900">+</span>
            <span className="text-base font-semibold tracking-tight">{copy.appName}</span>
          </a>
          <button type="button" onClick={onSignIn} className={`bg-white/70 dark:bg-stone-800/70 ${btnSecondary}`}>
            {copy.landing.signIn}
          </button>
        </header>

        <section className="relative grid items-center gap-10 pb-12 pt-10 sm:pt-16 lg:grid-cols-[1fr_1fr] lg:gap-16 lg:py-20">
          <div className="max-w-xl">
            <p className="mb-5 inline-flex rounded-full border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-teal-800 dark:border-teal-800 dark:bg-teal-950 dark:text-teal-200">
              {copy.landing.eyebrow}
            </p>
            <h1 className="text-balance text-4xl font-semibold leading-[1.05] tracking-[-0.04em] text-stone-950 sm:text-6xl dark:text-stone-50">
              {copy.landing.title}
            </h1>
            <p className={`mt-5 max-w-md text-base leading-7 sm:text-lg sm:leading-8 ${muted}`}>
              {copy.landing.body}
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={onSignIn} className={`${btnPrimary} min-h-12`}>
                {copy.landing.signIn} <span aria-hidden="true" className="ml-2">↗</span>
              </button>
              <button type="button" onClick={onUseLocal} className={`${btnSecondary} min-h-12`}>
                {copy.landing.useLocal}
              </button>
            </div>
            <p className={`mt-4 text-xs ${muted}`}>{copy.landing.note}</p>
          </div>

          {/* An illustration of the real home screen, with sample figures. */}
          <div className={`${card} mx-auto w-full max-w-md p-4 shadow-xl shadow-stone-900/10 sm:p-5 lg:mr-0`}>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-teal-800 dark:text-teal-300">{copy.landing.previewTitle}</p>
            <h2 className="mt-2 text-center text-2xl font-semibold tracking-tight text-emerald-800 dark:text-emerald-300">{copy.today.left(preview.amount)}</h2>
            <div aria-hidden="true" className="mt-4">
              <div className={`grid grid-cols-7 gap-1 text-center text-xs font-medium ${muted}`}>
                {copy.weekdays.map((day) => <span key={day}>{day}</span>)}
              </div>
              <div className="mt-1 grid grid-cols-7 gap-1">
                {preview.days.map(([day, value, tone]) => (
                  <span key={day} className={`flex aspect-square min-w-0 flex-col items-center justify-between rounded-lg border py-1 text-[11px] font-medium tabular-nums ${DAY_TONE[tone]}`}>
                    <span className="font-semibold">{day}</span>
                    <span>{value}</span>
                  </span>
                ))}
              </div>
            </div>
            <p className={`mt-4 text-sm font-medium ${muted}`}>{copy.landing.previewSubhead}</p>
          </div>
        </section>

        <section aria-labelledby="landing-highlights" className="relative grid gap-3 border-t border-stone-200 py-8 sm:grid-cols-3 dark:border-stone-700">
          <h2 id="landing-highlights" className="sr-only">{copy.landing.highlightsTitle}</h2>
          {copy.landing.highlights.map(([title, body], index) => (
            <article key={title} className={`${card} p-4 sm:p-5`}>
              <span className="text-sm font-semibold text-teal-800 dark:text-teal-300">0{index + 1}</span>
              <h3 className="mt-2 text-base font-semibold tracking-tight text-stone-900 dark:text-stone-100">{title}</h3>
              <p className={`mt-1 text-sm leading-6 ${muted}`}>{body}</p>
            </article>
          ))}
        </section>
      </div>
    </main>
  )
}
