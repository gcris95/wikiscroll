import {useEffect, useState} from 'react'

const KEY = 'wikiscroll:bookmarks'

function readBookmarks() {
  try{
    return JSON.parse(localStorage.getItem(KEY)) ?? []
  }
  catch{
    return []
  }
}

export const articleKey = (article, lang) => `${lang}:${article.pageid}`

export function useBookmarks() {
  const [bookmarks, setBookmarks] = useState(readBookmarks)

  useEffect(() => {
    try{
      localStorage.setItem(KEY, JSON.stringify(bookmarks))
    }
    catch{
      /* storage pieno o bloccato: ignoro */
    } 
  },[bookmarks])

  const isBookmarked = (article, lang) =>
    bookmarks.some((b) => b.key === articleKey(article, lang))

  const toggleBookmark = (article, lang) => {
    const key = articleKey(article, lang)
    setBookmarks((prev) =>
      prev.some((b) => b.key === key)
        ? prev.filter((b) => b.key !== key)
        : [
            ...prev,
            {
              key,
              title: article.title,
              description: article.description,
              thumb: article.thumbnail?.source,
              url: article.content_urls?.desktop?.page,
            },
          ]
    )
  }
  const removeBookmark = (key) =>
    setBookmarks((prev) => prev.filter((b) => b.key !== key))

  return { bookmarks, isBookmarked, toggleBookmark, removeBookmark }

}