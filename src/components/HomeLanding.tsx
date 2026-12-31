import { copy } from '../copy'

export function HomeLanding({ onSignIn, onUseLocal }: { onSignIn: () => void; onUseLocal: () => void }) {
  return (
    <main className="min-h-screen overflow-hidden bg-[#f7f7f2] text-stone-900">
      <div className="relative mx-auto max-w-7xl px-5 py-6 sm:px-8 lg:px-12">
        <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-48 h-[34rem] w-[34rem] rounded-full bg-teal-200/50 blur-3xl" />
        <header className="relative flex items-center justify-between">
          <a href="/" aria-label={copy.appName} className="flex items-center gap-3 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-stone-900 text-xl font-semibold text-white shadow-sm">+</span>
            <span className="text-base font-semibold tracking-tight">{copy.appName}</span>
          </a>
          <button
            type="button"
            onClick={onSignIn}
            className="rounded-full border border-stone-300 bg-white/70 px-4 py-2.5 text-sm font-medium text-stone-800 shadow-sm transition hover:-translate-y-0.5 hover:border-stone-400 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            {copy.landing.signIn}
          </button>
        </header>

        <section className="relative grid items-center gap-12 pb-16 pt-20 sm:pb-24 sm:pt-28 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20 lg:pt-32">
          <div className="max-w-xl">
            <p className="mb-6 inline-flex rounded-full border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-teal-800">
              {copy.landing.eyebrow}
            </p>
            <h1 className="max-w-lg text-5xl font-semibold leading-[0.98] tracking-[-0.055em] text-stone-950 sm:text-7xl">
              {copy.landing.title}
            </h1>
            <p className="mt-7 max-w-md text-lg leading-8 text-stone-600 sm:text-xl">
              {copy.landing.body}
            </p>
            <div className="mt-9 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={onSignIn}
                className="min-h-12 rounded-full bg-stone-900 px-6 text-sm font-semibold text-white shadow-lg shadow-stone-900/15 transition hover:-translate-y-0.5 hover:bg-stone-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
              >
                {copy.landing.signIn} <span aria-hidden="true" className="ml-2">↗</span>
              </button>
              <button
                type="button"
                onClick={onUseLocal}
                className="min-h-12 rounded-full px-3 text-sm font-semibold text-teal-800 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
              >
                {copy.landing.useLocal}
              </button>
            </div>
            <p className="mt-4 text-xs text-stone-500">{copy.landing.note}</p>
            <div>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xl lg:mr-0">
            <div aria-hidden="true" className="absolute -left-10 top-12 h-28 w-28 rounded-full border-[18px] border-amber-200/80" />
            <div className="relative rotate-1 rounded-[2rem] bg-stone-900 p-3 shadow-2xl shadow-stone-900/20 sm:p-5">
              <div className="rounded-[1.35rem] bg-[#f7f7f2] p-5 sm:p-7">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-700">{copy.landing.previewTitle}</p>
                    <h2 className="mt-2 text-2xl font-semibold tracking-tight text-stone-900 sm:text-3xl">November, feeling good.</h2>
                  </div>
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">Today</span>
                </div>
                <div className="mt-7 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-stone-200/70 sm:p-5">
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-xs font-medium text-stone-500">Available today</p>
                      <p className="mt-1 text-3xl font-semibold tracking-tight text-stone-900">$42.00</p>
                    </div>
                    <span className="text-sm font-medium text-teal-700">On track</span>
                  </div>
                  <div className="mt-5 h-3 overflow-hidden rounded-full bg-stone-100">
                    <div className="h-full w-[68%] rounded-full bg-teal-500" />
                  </div>
                  <div className="mt-5 grid grid-cols-7 gap-2 text-center text-[10px] font-semibold text-stone-400">
                    {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, index) => <span key={`${day}-${index}`}>{day}</span>)}
                  </div>
                  <div className="mt-2 grid grid-cols-7 gap-2">
                    {['#d8efe7', '#b9e1d3', '#e7c36c', '#b9e1d3', '#b9e1d3', '#e8e5dc', '#e8e5dc'].map((color, index) => (
                      <span key={index} className="aspect-square rounded-lg" style={{ backgroundColor: color }} />
                    ))}
                  </div>
                </div>
                <p className="mt-5 text-sm font-medium text-stone-500">{copy.landing.previewSubhead}</p>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="landing-highlights" className="relative grid gap-4 border-t border-stone-200 py-8 sm:grid-cols-3 sm:py-10">
          <h2 id="landing-highlights" className="sr-only">Why use Fun Finance</h2>
          {copy.landing.highlights.map(([title, body], index) => (
            <article key={title} className="rounded-2xl p-4 sm:p-5">
              <span className="text-sm font-semibold text-teal-700">0{index + 1}</span>
              <h3 className="mt-3 text-base font-semibold tracking-tight text-stone-900">{title}</h3>
              <p className="mt-2 max-w-xs text-sm leading-6 text-stone-600">{body}</p>
            </article>
          ))}
        </section>
      </div>
    </main>
  )
}
