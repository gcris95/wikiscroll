import { useState } from 'react'
import Feed from './components/Feed'
import Favorites from './components/Favorites'
import Topics from './components/Topics'
import { useLikes } from './hooks/useLikes'
import { TOPICS } from './topics.js'
import {HeartIcon, TagIcon} from '@heroicons/react/16/solid'

const LANGS = {
  it: '🇮🇹 Italiano',
  en: '🇬🇧 English',
  es: '🇪🇸 Español',
  fr: '🇫🇷 Français',
  de: '🇩🇪 Deutsch',
}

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
    // teniamo solo id che esistono ancora nell'elenco
    return saved.filter((id) => TOPICS.some((t) => t.id === id))
  } catch {
    return []
  }
}

export default function App() {
  const [lang, setLang] = useState(readLang)
  const [topics, setTopics] = useState(readTopics)
  const [panelOpen, setPanelOpen] = useState(false)
  const [topicsOpen, setTopicsOpen] = useState(false)
  const { likes, isLiked, toggleLike, removeLike } = useLikes()

  const topicQuery = [
    ...new Set(
      TOPICS.filter((t) => topics.includes(t.id)).flatMap((t) => t.keys)
    ),
  ].join('|')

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
      <Feed
        key={`${lang}:${topicQuery}`}
        lang={lang}
        topicQuery={topicQuery}
        isLiked={isLiked}
        toggleLike={toggleLike}
      />
      <div className="fixed left-0 top-0 z-10 flex flex-col gap-2 p-3">
        <button
          onClick={() => setPanelOpen(true)}
          aria-label="Apri i preferiti"
          className="flex gap-2 z-20 rounded-full bg-white/60 px-3 py-1.5 text-sm text-black backdrop-blur cursor-pointer"
        >
          <HeartIcon className="h-6 w-6" />
          {likes.length}
        </button>

        <button
          onClick={() => setTopicsOpen(true)}
          aria-label="Scegli gli argomenti"
          className="flex gap-2 z-20 rounded-full bg-white/60 px-3 py-1.5 text-sm text-black backdrop-blur cursor-pointer"
        >
          <TagIcon className="h-6 w-6" />
          {topics.length === 0 ? 'Everything' : topics.length}
        </button>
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