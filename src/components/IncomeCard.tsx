import { copy } from '../copy'

/** Item 12: the first-run prompt becomes an actionable card. Shown only while allowanceSource === 'none'. */
export function IncomeCard({ onAddIncome }: { onAddIncome: () => void }) {
  return (
    <div
      role="status"
      data-testid="income-prompt"
      className="rounded-2xl border border-stone-200 bg-white px-4 py-4 text-center dark:border-stone-700 dark:bg-stone-900"
    >
      <p className="text-base font-medium text-stone-800">{copy.incomePrompt}</p>
      <p className="mt-1 text-sm text-stone-600">{copy.incomePromptDetail}</p>
      <button
        type="button"
        onClick={onAddIncome}
        className="mt-3 rounded-full bg-stone-800 px-5 py-2 text-sm font-medium text-stone-50 transition hover:bg-stone-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
      >
        {copy.addIncome}
      </button>
    </div>
  )
}
