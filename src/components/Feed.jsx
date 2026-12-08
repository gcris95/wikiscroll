import { useCallback, useEffect, useRef, useState } from 'react'
import ArticleCard from './ArticleCard'
import { fetchRandomArticles, fetchTrending } from '../api/wikipedia'
import { HeartIcon, ShareIcon} from '@heroicons/react/16/solid'

const btn =
  'flex h-12 w-12 items-center justify-center rounded-full text-2xl transition active:scale-90 ' +
  'bg-black/40 text-white backdrop-blur md:bg-white/10 md:hover:bg-white/20 cursor-pointer'

export default function Feed({ lang, mode = 'foryou', topicQuery, isLiked, toggleLike }) {
  const [articles, setArticles] = useState([])
  const [loading, setLoading] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)

  const loadingRef = useRef(false)
  const rootRef = useRef(null)
  const sentinelRef = useRef(null)
  const doneRef = useRef(false)

  const loadMore = useCallback(async () => {
    if (loadingRef.current || doneRef.current) return
    loadingRef.current = true
    setLoading(true)

    const fresh =
      mode === 'trending'
        ? await fetchTrending(lang)
        : await fetchRandomArticles(5, lang, topicQuery)

    // La classifica è una lista finita: dopo il primo caricamento riuscito basta
    if (mode === 'trending' && fresh.length > 0) doneRef.current = true

    setArticles((prev) => {
      const seen = new Set(prev.map((a) => a.pageid))
      return [...prev, ...fresh.filter((a) => !seen.has(a.pageid))]
    })

    loadingRef.current = false
    setLoading(false)
  }, [lang, mode, topicQuery])

  // Sentinella: carica altri articoli
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) loadMore()
      },
      { root: rootRef.current, rootMargin: '0px 0px 200% 0px' }
    )
    observer.observe(sentinelRef.current)
    return () => observer.disconnect()
  }, [loadMore, articles.length])

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveIndex(Number(entry.target.dataset.index))
          }
        }
      },
      { root: rootRef.current, threshold: 0.6 }
    )
    rootRef.current
      .querySelectorAll('[data-index]')
      .forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [articles.length])

  const active = articles[activeIndex]
  const url = active?.content_urls?.desktop?.page

  const share = async () => {
    if (!url) return
    try {
      if (navigator.share) {
        await navigator.share({ title: active.title, url })
      } else {
        await navigator.clipboard.writeText(url)
        alert('Link copiato negli appunti')
      }
    } catch {
      /* condivisione annullata */
    }
  }

  const liked = active ? isLiked(active, lang) : false

  return (
    <>
      <div className="flex h-dvh items-center justify-center bg-neutral-950">
        <div className="relative h-dvh w-full md:h-[92dvh] md:w-auto md:aspect-9/16">
          <main
            ref={rootRef}
            className="no-scrollbar h-full w-full snap-y snap-mandatory overflow-y-scroll overscroll-contain [overflow-anchor:none] md:rounded-2xl"
          >
            {articles.map((article, i) => (
              <div
                key={article.pageid}
                data-index={i}
                className="h-full snap-start snap-always"
              >
                <ArticleCard article={article} />
              </div>
            ))}

            <div ref={sentinelRef} className="h-px" />
          </main>

          {active && (
            <div className="absolute bottom-10 right-3 z-10 flex flex-col items-center gap-5 md:-right-auto md:bottom-4 md:right-auto md:left-full md:ml-5">
              <button
                onClick={() => toggleLike(active, lang)}
                aria-label={liked ? 'Rimuovi dai preferiti' : 'Aggiungi ai preferiti'}
                className={btn}
              >
                {liked ? <HeartIcon className="h-8 w-8 text-red-500" /> : <HeartIcon className="h-8 w-8" />}
              </button>
              <button onClick={share} aria-label="Condividi" className={btn}>
                <ShareIcon className="h-8 w-8" />
              </button>
            </div>
          )}
        </div>
      </div>

      {loading && (
        <div
          className={`pointer-events-none fixed inset-0 flex items-center justify-center text-white ${
            articles.length === 0 ? 'bg-black' : ''
          }`}
        >
          <p className="animate-pulse rounded-full bg-black/60 px-4 py-2 text-sm">
            Loading...
          </p>
        </div>
      )}

      {!loading && articles.length === 0 && (
        <div className="fixed inset-0 flex flex-col items-center justify-center gap-4 text-white">
          <p>Unable to load articles</p>
          <button
            onClick={loadMore}
            className="rounded-full bg-white px-5 py-2 font-semibold text-black"
          >
            Try Again
          </button>
        </div>
      )}
    </>
  )
}