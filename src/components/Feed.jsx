import { useCallback, useEffect, useRef, useState } from 'react'
import ArticleCard from './ArticleCard'
import { fetchRandomArticles, fetchTrending, fetchDidYouKnow } from '../api/wikipedia'
import { HandThumbUpIcon, HandThumbDownIcon, BookmarkIcon, ShareIcon} from '@heroicons/react/24/outline'
import { HandThumbUpIcon as LikeSolid, HandThumbDownIcon as DislikeSolid, BookmarkIcon as MarkSolid} from '@heroicons/react/24/solid' 

const btn =
  'flex h-12 w-12 items-center justify-center rounded-full text-2xl transition active:scale-90 ' +
  'bg-black/30 text-white backdrop-blur md:bg-white/10 md:hover:bg-white/20 cursor-pointer'

export default function Feed({
  lang,
  mode = 'foryou',
  topicQuery,
  likedTitles = [],
  dislikes = [],
  isLiked,
  toggleLike,
  isDisliked,
  toggleDislike,
  isBookmarked,
  toggleBookmark
}) {
  const [articles, setArticles] = useState([])
  const [loading, setLoading] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)

  const loadingRef = useRef(false)
  const rootRef = useRef(null)
  const sentinelRef = useRef(null)
  const doneRef = useRef(false)
  const likedRef = useRef(likedTitles)
  const dislikedRef = useRef(dislikes)
  useEffect(() => {
    likedRef.current = likedTitles
    dislikedRef.current = dislikes
  })

  useEffect(() => {
    likedRef.current = likedTitles
  })

  const loadMore = useCallback(async () => {
    if (loadingRef.current || doneRef.current) return
    loadingRef.current = true
    setLoading(true)

    const notDisliked = (a) =>
    !dislikedRef.current.some((d) => d.pageid === a.pageid)

    let fresh
      if (mode === 'trending') {
        fresh = (await fetchTrending(lang))
          .filter(notDisliked)
          .map((a, i) => ({ ...a, rank: i + 1 }))
      } else if (mode === 'dyk') {
        fresh = (await fetchDidYouKnow(5)).filter(notDisliked)
      } else {
        fresh = await fetchRandomArticles(
          5,
          lang,
          topicQuery,
          likedRef.current,
          dislikedRef.current
        )
      }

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

  const disliked = active ? isDisliked(active, lang) : false

  const bookmarked = active ? isBookmarked(active, lang) : false

  const dislike = () => {
    if (!active) return
    toggleDislike(active, lang) 
  }

  return (
    <>
        <div className="relative h-full w-full">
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
            <div className="absolute bottom-10 right-3 flex flex-col items-center gap-5 md:-right-auto md:bottom-4 md:right-auto md:left-full md:ml-5">
              <button 
                onClick={() => toggleLike(active, lang)}
                aria-label={liked ? 'Remove favorite' : 'Add to favorites'}
                className={btn}>
               {liked ? <LikeSolid className="h-7 w-7" /> : <HandThumbUpIcon className="h-7 w-7" />}
              </button>

              <button 
              onClick={dislike}
              aria-label={disliked ? 'Remove dislike' : 'Add dislike'}
              className={btn}>
                {disliked ? <DislikeSolid className="h-7 w-7" /> : <HandThumbDownIcon className="h-7 w-7" />}
              </button>

              <button 
                onClick={() => toggleBookmark(active, lang)}
                aria-label={bookmarked ? 'Remove bookmark' : 'Add bookmark'}
                className={btn}>
               {bookmarked ? <MarkSolid className="h-7 w-7 text-blue-500" /> : <BookmarkIcon className="h-7 w-7" />}
              </button>

              <button onClick={share} aria-label="Share" className={btn}>
                <ShareIcon className="h-7 w-7" />
              </button>
            </div>
          )}
        </div>

      {loading && articles.length === 0 && (
        <div
          className="pointer-events-none fixed inset-0 flex items-center justify-center text-white"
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