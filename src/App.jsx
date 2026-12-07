import { useState } from 'react'
import Feed from './components/Feed'
import Favorites from './components/Favorites'
import { useLikes } from './hooks/useLikes'
import {HeartIcon} from '@heroicons/react/16/solid'

const LANGS = {
  it: '🇮🇹 Italiano',
  en: '🇬🇧 English',
  es: '🇪🇸 Español',
  fr: '🇫🇷 Français',
  de: '🇩🇪 Deutsch',
}

const LANG_KEY = 'wikitok:lang'

function readLang() {
  try {
    const saved = localStorage.getItem(LANG_KEY)
    return saved in LANGS ? saved : 'it'
  } catch {
    return 'it'
  }
}

export default function App() {
  const [lang, setLang] = useState(readLang)
  const [panelOpen, setPanelOpen] = useState(false)
  const { likes, isLiked, toggleLike, removeLike } = useLikes()

  const changeLang = (e) => {
    const next = e.target.value
    setLang(next)
    try {
      localStorage.setItem(LANG_KEY, next)
    } catch {
      /* ignoriamo */
    }
  }

  return (
    <>
      <Feed key={lang} lang={lang} isLiked={isLiked} toggleLike={toggleLike} />

      <button
        onClick={() => setPanelOpen(true)}
        aria-label="Apri i preferiti"
        className="fixed left-3 top-3 z-20 flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1.5 text-sm text-white backdrop-blur cursor-pointer"
      >
        <HeartIcon className="h-5 w-5 shrink-0 text-red-500" />
        <span>{likes.length}</span>
      </button>

      <select
        value={lang}
        onChange={changeLang}
        aria-label="Lingua"
        className="fixed right-3 top-3 z-20 rounded-full bg-black/60 px-3 py-1.5 text-sm text-white backdrop-blur"
      >
        {Object.entries(LANGS).map(([code, label]) => (
          <option key={code} value={code} className="bg-neutral-900">
            {label}
          </option>
        ))}
      </select>

      <Favorites
        open={panelOpen}
        onClose={() => setPanelOpen(false)}
        likes={likes}
        onRemove={removeLike}
      />
    </>
  )
}