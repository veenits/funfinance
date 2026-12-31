import { copy } from '../copy'
import { btnPrimary, card, muted } from './ui'

/** Item 12: the first-run prompt becomes an actionable card. Shown only while allowanceSource === 'none'. */
export function IncomeCard({ onAddIncome }: { onAddIncome: () => void }) {
  return (
    <div role="status" data-testid="income-prompt" className={`${card} px-4 py-4 text-center`}>
      <p className="text-balance text-base font-medium text-stone-800 dark:text-stone-100">{copy.incomePrompt}</p>
      <p className={`mt-1 text-balance text-sm ${muted}`}>{copy.incomePromptDetail}</p>
      <button type="button" onClick={onAddIncome} className={`mt-3 ${btnPrimary}`}>
        {copy.addIncome}
      </button>
    </div>
  )
}
