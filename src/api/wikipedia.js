export async function fetchRandomArticle(lang = 'it', maxTries = 5) {
  for (let i = 0; i < maxTries; i++) {
    const res = await fetch(
      `https://${lang}.wikipedia.org/api/rest_v1/page/random/summary`
    )
    if (!res.ok) throw new Error(`Errore Wikipedia: ${res.status}`)

    const data = await res.json()
    const isValid =
      data.type === 'standard' && data.extract && data.extract.length > 80

    if (isValid) return data
  }
  throw new Error('Nessun articolo valido trovato')
}

async function fetchByTopic(count, lang, topicQuery) {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    origin: '*', 
    generator: 'search',
    gsrsearch: `articletopic:${topicQuery}`,
    gsrnamespace: '0',
    gsrlimit: String(count * 2), 
    gsrsort: 'random',
    prop: 'extracts|pageimages|description|info',
    exintro: '1',
    explaintext: '1',
    exchars: '600',
    exlimit: 'max',
    piprop: 'thumbnail',
    pithumbsize: '800',
    pilimit: 'max',
    inprop: 'url',
  })

  const res = await fetch(`https://${lang}.wikipedia.org/w/api.php?${params}`)
  if (!res.ok) throw new Error(`Errore Wikipedia: ${res.status}`)

  const data = await res.json()
  if (data.error) throw new Error(data.error.info)

  return Object.values(data.query?.pages ?? {})
    .sort((a, b) => a.index - b.index)
    .filter((p) => p.extract && p.extract.length > 80)
    .slice(0, count)
    .map((p) => ({
      pageid: p.pageid,
      title: p.title,
      description: p.description,
      extract: p.extract,
      thumbnail: p.thumbnail ? { source: p.thumbnail.source } : undefined,
      content_urls: { desktop: { page: p.fullurl } },
    }))
}

export async function fetchRandomArticles(count = 5, lang = 'it', topicQuery = '') {
  if (topicQuery) {
    try {
      return await fetchByTopic(count, lang, topicQuery)
    } catch (e) {
      console.error(e)
      return []
    }
  }

  const results = await Promise.allSettled(
    Array.from({ length: count }, () => fetchRandomArticle(lang))
  )
  return results.filter((r) => r.status === 'fulfilled').map((r) => r.value)
}

export async function fetchTrending(lang = 'it') {
  for (let daysAgo = 1; daysAgo <= 3; daysAgo++) {
    const d = new Date(Date.now() - daysAgo * 86_400_000)
    const y = d.getUTCFullYear()
    const m = String(d.getUTCMonth() + 1).padStart(2, '0')
    const day = String(d.getUTCDate()).padStart(2, '0')

    try {
      const res = await fetch(
        `https://${lang}.wikipedia.org/api/rest_v1/feed/featured/${y}/${m}/${day}`
      )
      if (!res.ok) continue

      const data = await res.json()
      const items = (data.mostread?.articles ?? [])
        .filter(
          (a) =>
            a.type === 'standard' &&
            a.pageid &&
            a.extract &&
            a.extract.length > 80
        )
        .map((a, i) => ({ ...a, rank: a.rank ?? i + 1 }))

      if (items.length > 0) return items
    } catch (e) {
      console.error(e)
    }
  }
  return []
}