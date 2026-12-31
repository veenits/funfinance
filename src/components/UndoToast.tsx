import { undoCopy } from '../copy/undo'

/**
 * Item 5: shown for about 5 seconds after a delete (the timing lives in the
 * caller's undo buffer). A polite live region announces it; Undo is a real
 * button so it works by touch, mouse and keyboard.
 */
export function UndoToast({ onUndo }: { onUndo: () => void }) {
  return (
    <div
      role="status"
      className="fixed bottom-24 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-transparent bg-stone-900 py-1 pl-5 pr-2 text-sm text-stone-50 shadow-xl md:bottom-5 dark:border-stone-500"
    >
      <p>{undoCopy.deleted}</p>
      <span aria-hidden="true">·</span>
      <button
        type="button"
        onClick={onUndo}
        className="min-h-11 min-w-11 rounded-full px-3 font-semibold text-teal-300 underline underline-offset-2 transition hover:text-teal-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300"
      >
        {undoCopy.undo}
      </button>
    </div>
  )
}
