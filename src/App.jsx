import { useState } from 'react'
import Feed from './components/Feed'
import Favorites from './components/Favorites'
import Topics from './components/Topics'
import { useLikes } from './hooks/useLikes'
import { TOPICS } from './topics'
import { HeartIcon, TagIcon } from '@heroicons/react/16/solid'

const LANGS = {
  it: '🇮🇹 Italiano',
  en: '🇬🇧 English',
  es: '🇪🇸 Español',
  fr: '🇫🇷 Français',
  de: '🇩🇪 Deutsch',
}

const TABS = [
  { id: 'foryou', label: 'For you' },
  { id: 'trending', label: 'Trending' },
]

const LANG_KEY = 'wikitok:lang'
const TOPICS_KEY = 'wikitok:topics'

function readLang() {
  try {
    const saved = localStorage.getItem(LANG_KEY)
    return saved in LANGS ? saved : 'it'
  } catch {
    return 'it'
  }
}

function readTopics() {
  try {
    const saved = JSON.parse(localStorage.getItem(TOPICS_KEY)) ?? []
    return saved.filter((id) => TOPICS.some((t) => t.id === id))
  } catch {
    return []
  }
}

export default function App() {
  const [lang, setLang] = useState(readLang)
  const [topics, setTopics] = useState(readTopics)
  const [tab, setTab] = useState('foryou')
  const [panelOpen, setPanelOpen] = useState(false)
  const [topicsOpen, setTopicsOpen] = useState(false)
  const { likes, isLiked, toggleLike, removeLike } = useLikes()

  // Es. "biology|chemistry|history": stringa vuota = nessun filtro
  const topicQuery =
    tab === 'foryou'
      ? [
          ...new Set(
            TOPICS.filter((t) => topics.includes(t.id)).flatMap((t) => t.keys)
          ),
        ].join('|')
      : ''

  const changeLang = (e) => {
    const next = e.target.value
    setLang(next)
    try {
      localStorage.setItem(LANG_KEY, next)
    } catch {
      /* ignoriamo */
    }
  }

  const applyTopics = (next) => {
    setTopics(next)
    setTopicsOpen(false)
    try {
      localStorage.setItem(TOPICS_KEY, JSON.stringify(next))
    } catch {
      /* ignoriamo */
    }
  }

  return (
    <>
      {/* key: cambiando scheda, lingua o argomenti il Feed riparte da zero */}
      <Feed
        key={`${tab}:${lang}:${topicQuery}`}
        lang={lang}
        mode={tab}
        topicQuery={topicQuery}
        isLiked={isLiked}
        toggleLike={toggleLike}
      />

      {/* Schede */}
      <nav className="fixed left-1/2 top-3 z-20 flex -translate-x-1/2 gap-1 rounded-full bg-black/60 p-1 text-sm backdrop-blur">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            aria-pressed={tab === t.id}
            className={`rounded-full px-3 py-1 font-semibold transition cursor-pointer ${
              tab === t.id ? 'bg-white text-black' : 'text-white/80'
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <div className="fixed left-0 top-0 z-10 flex flex-col gap-2 p-3">
        <button
          onClick={() => setPanelOpen(true)}
          aria-label="Apri i preferiti"
          className="flex gap-2 z-20 rounded-full px-3 py-1.5 text-sm text-white backdrop-blur cursor-pointer"
        >
          <HeartIcon className="h-6 w-6 text-red-500" />
          {likes.length}
        </button>

        {tab === 'foryou' && (
          <button
            onClick={() => setTopicsOpen(true)}
            aria-label="Scegli gli argomenti"
            className="flex gap-2 z-20 rounded-full  px-3 py-1.5 text-sm text-white backdrop-blur cursor-pointer"
          >
            <TagIcon className="h-6 w-6 text-yellow-600" />
            {topics.length === 0 ? 'Everything' : topics.length}
          </button>
        )}
      </div>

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

      <Topics
        open={topicsOpen}
        selected={topics}
        onApply={applyTopics}
        onClose={() => setTopicsOpen(false)}
      />
    </>
  )
}