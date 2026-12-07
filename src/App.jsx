import { useState } from 'react'
import Feed from './components/Feed'
import { useLikes } from './hooks/useLikes'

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
  const { isLiked, toggleLike } = useLikes()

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
      {/* key={lang}: cambiando lingua il Feed riparte da zero */}
      <Feed key={lang} lang={lang} isLiked={isLiked} toggleLike={toggleLike} />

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
    </>
  )
}