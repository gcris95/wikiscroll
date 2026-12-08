import { useEffect, useState } from 'react'
import { articleKey } from './useLikes'

const KEY = 'wikitok:dislikes'

function readDislikes() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? []
  } catch {
    return []
  }
}

export function useDislikes() {
  const [dislikes, setDislikes] = useState(readDislikes)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(dislikes))
    } catch {
      /* storage pieno o bloccato: ignoriamo */
    }
  }, [dislikes])

  const isDisliked = (article, lang) =>
    dislikes.some((d) => d.key === articleKey(article, lang))

  const toggleDislike = (article, lang) => {
    const key = articleKey(article, lang)
    setDislikes((prev) =>
      prev.some((d) => d.key === key)
        ? prev.filter((d) => d.key !== key)
        : [...prev, { key, lang, pageid: article.pageid, title: article.title }]
    )
  }

  const removeDislike = (key) =>
    setDislikes((prev) => prev.filter((d) => d.key !== key))

  return { dislikes, isDisliked, toggleDislike, removeDislike }
}