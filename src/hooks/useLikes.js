import { useEffect, useState } from 'react'

const KEY = 'wikiscroll:likes'

function readLikes() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? []
  } catch {
    return []
  }
}

export const articleKey = (article, lang) => `${lang}:${article.pageid}`

export function useLikes() {
  const [likes, setLikes] = useState(readLikes)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(likes))
    } catch {
      /* storage pieno o bloccato: ignoro */
    }
  }, [likes])

  const isLiked = (article, lang) =>
    likes.some((l) => l.key === articleKey(article, lang))

  const toggleLike = (article, lang) => {
    const key = articleKey(article, lang)
    setLikes((prev) =>
      prev.some((l) => l.key === key)
        ? prev.filter((l) => l.key !== key)
        : [
            ...prev,
            {
              key,
              title: article.title,
              url: article.content_urls?.desktop?.page,
            },
          ]
    )
  }

  return { likes, isLiked, toggleLike }
}