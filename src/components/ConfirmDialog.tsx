import { useEffect, useRef } from 'react'
import { copy } from '../copy'

export function ConfirmDialog({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        onCancel()
      }}
      aria-labelledby="confirm-title"
      className="m-auto w-[min(92vw,22rem)] rounded-2xl border border-stone-200 bg-white p-5 text-stone-900 shadow-xl backdrop:bg-stone-900/40"
    >
      <h3 id="confirm-title" className="text-base font-semibold">{copy.confirm.title}</h3>
      <p className="mt-1 text-sm text-stone-700">{copy.confirm.body}</p>
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" autoFocus onClick={onCancel} className="rounded-full border border-stone-300 px-4 py-2 text-sm font-medium hover:bg-stone-100">
          {copy.confirm.no}
        </button>
        <button type="button" onClick={onConfirm} className="rounded-full bg-stone-800 px-4 py-2 text-sm font-medium text-stone-50 hover:bg-stone-700">
          {copy.confirm.yes}
        </button>
      </div>
    </dialog>
  )
}
