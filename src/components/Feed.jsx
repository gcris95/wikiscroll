import { useCallback, useEffect, useRef, useState } from 'react'
import ArticleCard from './ArticleCard'
import { fetchRandomArticles } from '../api/wikipedia'

export default function Feed({ lang = 'it' }) {
  const [articles, setArticles] = useState([])
  const [loading, setLoading] = useState(false)

  const loadingRef = useRef(false)
  const rootRef = useRef(null)
  const sentinelRef = useRef(null)

  const loadMore = useCallback(async () => {
    if (loadingRef.current) return
    loadingRef.current = true
    setLoading(true)

    const fresh = await fetchRandomArticles(5, lang)

    setArticles((prev) => {
      const seen = new Set(prev.map((a) => a.pageid))
      return [...prev, ...fresh.filter((a) => !seen.has(a.pageid))]
    })

    loadingRef.current = false
    setLoading(false)
  }, [lang])

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) loadMore()
      },
      {
        root: rootRef.current,
        rootMargin: '0px 0px 200% 0px',
      }
    )
    observer.observe(sentinelRef.current)
    return () => observer.disconnect()
  }, [loadMore, articles.length])

  return (
    <>
        <div className="flex h-dvh items-center justify-center bg-neutral-950">
            <main
                ref={rootRef}
                className="no-scrollbar h-dvh w-full snap-y snap-mandatory overflow-y-scroll overscroll-contain [overflow-anchor:none] md:h-[92dvh] md:w-auto md:aspect-9/16 md:overflow-y-scroll md:rounded-2xl"
            >
            {articles.map((article) => (
                <div
                    key={article.pageid}
                    className="h-full snap-start snap-always"
                >
                    <ArticleCard article={article} />
                </div>
                ))}

                <div ref={sentinelRef} className="h-px" />
            </main>
        </div>

      {loading && (
        <div
          className={`pointer-events-none fixed inset-0 flex items-center justify-center text-white ${
            articles.length === 0 ? 'bg-black' : ''
          }`}
        >
          <p className="animate-pulse rounded-full bg-black/60 px-4 py-2 text-sm">
            Caricamento…
          </p>
        </div>
      )}

      {!loading && articles.length === 0 && (
        <div className="fixed inset-0 flex flex-col items-center justify-center gap-4 text-white">
          <p>😕 Non riesco a caricare gli articoli</p>
          <button
            onClick={loadMore}
            className="rounded-full bg-white px-5 py-2 font-semibold text-black"
          >
            Riprova
          </button>
        </div>
      )}
    </>
  )
}