import { useEffect } from 'react'
import { XMarkIcon } from '@heroicons/react/16/solid'

export default function Favorites({ open, onClose, bookmarks, onRemove }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const items = [...bookmarks ].reverse()

  return (
    <>
      <div
        onClick={onClose}
        className={`fixed inset-0 z-30 bg-black/60 transition-opacity duration-300 ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      <aside
        inert={!open}
        className={`fixed inset-y-0 left-0 z-40 flex w-full max-w-sm flex-col bg-neutral-900 text-white shadow-2xl transition-transform duration-300 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <header className="flex items-center justify-between border-b border-white/10 p-4">
          <h2 className="text-lg font-bold">Favorites ({bookmarks.length})</h2>
          <button
            onClick={onClose}
            aria-label="Chiudi"
            className="flex h-9 w-15 items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
          >
            Close
          </button>
        </header>

        {items.length === 0 ? (
          <p className="p-6 text-center text-sm text-white/60">
            No favorites yet. Add some articles to your favorites to see them here.
          </p>
        ) : (
          <ul className="flex-1 divide-y divide-white/10 overflow-y-auto">
            {items.map((item) => (
              <li key={item.key} className="flex items-center gap-3 p-4">
                {item.thumb ? (
                  <img
                    src={item.thumb}
                    alt=""
                    className="h-14 w-14 shrink-0 rounded-lg object-cover"
                  />
                ) : (
                  <div className="h-14 w-14 shrink-0 rounded-lg bg-linear-to-br from-indigo-700 to-purple-800" />
                )}

                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="min-w-0 flex-1"
                >
                  <p className="truncate font-semibold hover:underline">
                    {item.title}
                  </p>
                  {item.description && (
                    <p className="truncate text-xs text-white/60">
                      {item.description}
                    </p>
                  )}
                </a>

                <button
                  onClick={() => onRemove(item.key)}
                  aria-label={`Rimuovi ${item.title}`}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
                >
                  <XMarkIcon className="h-5 w-5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>
    </>
  )
}