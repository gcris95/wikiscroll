import { useState } from 'react'
import { TOPICS } from '../topics.js'

function Picker({ selected, onApply, onClose }) {
  const [draft, setDraft] = useState(selected)

  const toggle = (id) =>
    setDraft((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85dvh] w-full max-w-lg flex-col rounded-t-3xl bg-neutral-900 text-white shadow-2xl sm:rounded-3xl"
      >
        <header className="flex items-center justify-between p-5 pb-2">
          <div>
            <h2 className="text-lg font-bold">Topics</h2>
            <p className="text-xs text-white/60">
              {draft.length === 0
                ? 'No selection: you will see everything'
                : `${draft.length} selected`}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
          >
            ✕
          </button>
        </header>

        <div className="flex flex-wrap gap-2 overflow-y-auto p-5">
          {TOPICS.map((t) => {
            const on = draft.includes(t.id)
            return (
              <button
                key={t.id}
                onClick={() => toggle(t.id)}
                aria-pressed={on}
                className={`rounded-full border px-4 py-2 text-sm font-medium transition active:scale-95 cursor-pointer ${
                  on
                    ? 'border-white bg-white text-black'
                    : 'border-white/20 bg-white/5 text-white hover:bg-white/10'
                }`}
              >
                {t.emoji} {t.label}
              </button>
            )
          })}
        </div>

        <footer className="flex gap-3 border-t border-white/10 p-4">
          <button
            onClick={() => setDraft([])}
            className="rounded-full px-5 py-2.5 text-sm font-semibold text-white/80 hover:bg-white/10 cursor-pointer"
          >
            Deselect All
          </button>
          <button
            onClick={() => onApply(draft)}
            className="flex-1 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-black active:scale-95 cursor-pointer"
          >
            Apply
          </button>
        </footer>
      </div>
    </div>
  )
}

export default function Topics({ open, selected, onApply, onClose }) {
  if (!open) return null
  return <Picker selected={selected} onApply={onApply} onClose={onClose} />
}