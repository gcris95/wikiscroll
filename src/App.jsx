import { useState } from 'react'
import Feed from './components/Feed'
import Favorites from './components/Favorites'
import Topics from './components/Topics'
import { useLikes, articleKey } from './hooks/useLikes'
import { useBookmarks } from './hooks/useBookmarks'
import { useDislikes } from './hooks/useDislikes'
import { TOPICS } from './topics'
import { BookmarkIcon, TagIcon } from '@heroicons/react/16/solid'

const LANGS = {
  it: '🇮🇹',
  en: '🇬🇧',
  es: '🇪🇸',
  fr: '🇫🇷',
  de: '🇩🇪',
}

const TABS = [
  { id: 'foryou', label: 'For you' },
  { id: 'trending', label: 'Trending' },
]

const LANG_KEY = 'wikitok:lang'
const TOPICS_KEY = 'wikitok:topics'
const railBtn =
  'relative flex h-12 w-12 items-center justify-center rounded-full text-2xl transition active:scale-90 ' +
  'bg-black/30 text-white backdrop-blur md:bg-white/10 md:hover:bg-white/20 cursor-pointer'

const badge =
  'absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-[11px] font-bold text-black'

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
  const {likes, isLiked, toggleLike, removeLike } = useLikes()
  const {dislikes, isDisliked, toggleDislike, removeDislike } = useDislikes()
  const {bookmarks, isBookmarked, toggleBookmark, removeBookmark } = useBookmarks()

  // Mettere un like toglie il dislike, e viceversa
  const handleLike = (article, l) => {
    if (isDisliked(article, l)) removeDislike(articleKey(article, l))
    toggleLike(article, l)
  }

  const handleDislike = (article, l) => {
    if (isLiked(article, l)) removeLike(articleKey(article, l))
    toggleDislike(article, l)
  }

  // Solo i dislike della lingua attuale (gli id non valgono tra Wikipedia diverse)
  const dislikesForLang = dislikes.filter((d) => d.lang === lang)

  // Es. "biology|chemistry|history": stringa vuota = nessun filtro
  const topicQuery =
    tab === 'foryou'
      ? [
          ...new Set(
            TOPICS.filter((t) => topics.includes(t.id)).flatMap((t) => t.keys)
          ),
        ].join('|')
      : ''
  
  const likedTitles = likes.filter((l) => l.key.startsWith(`${lang}:`)).map((l) => l.title)
      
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
    <div className="flex h-dvh items-center justify-center bg-neutral-950">
      {/* Riga: [colonna sinistra] [Feed] [spazio]. Alta quanto il frame da md in su */}
      <div className="flex h-dvh w-full md:h-[92dvh] md:w-auto">
        {/* Colonna sinistra: sovrapposta su mobile, a sinistra del frame da md in su */}
        <div className="fixed left-3 top-3 z-20 flex flex-col gap-4 md:static md:w-20 md:shrink-0 md:items-end md:pr-5 md:pt-4">
          <button
            onClick={() => setPanelOpen(true)}
            aria-label="Open bookmarks"
            className={railBtn}
          >
            <BookmarkIcon className="h-7 w-7 text-yellow-600" />
            {bookmarks.length > 0 && <span className={badge}>{bookmarks.length}</span>}
          </button>

          
          <button
            onClick={() => setTopicsOpen(true)}
            aria-label="Choose topics"
            className={railBtn}
          >
            <TagIcon className="h-7 w-7 text-yellow-600" />
            {topics.length > 0 && <span className={badge}>{topics.length}</span>}
          </button>
        </div>

        {/* key: cambiando scheda, lingua o argomenti il Feed riparte da zero */}
        <Feed
          key={`${tab}:${lang}:${topicQuery}`}
          lang={lang}
          mode={tab}
          topicQuery={topicQuery}
          likedTitles={tab === 'foryou' ? likedTitles : []}
          dislikes={dislikesForLang}
          isLiked={isLiked}
          toggleLike={handleLike}
          isDisliked={isDisliked}
          toggleDislike={handleDislike}
          isBookmarked={isBookmarked}
          toggleBookmark={toggleBookmark}
        />

        {/* Spazio speculare a sinistra (dove stanno like e share): tiene il frame centrato */}
        <div className="hidden md:block md:w-20 md:shrink-0" />
      </div>
    </div>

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
      bookmarks={bookmarks}
      onRemove={removeBookmark}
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