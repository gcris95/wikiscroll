// ---- Impostazioni della personalizzazione ----
const PERSONAL_SHARE = 0.6 // quota del lotto basata sui like (0 = disattiva)
const RECENT_LIKES = 10 // quanti dei like più recenti considerare
const MAX_SEEDS = 6 // quanti like usare come "semi" per ogni richiesta
const BLOCK_SIMILAR = 40 // quanti articoli simili nascondere per ogni dislike

const shuffle = (arr) => {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// Alterna gli elementi di due liste: a1, b1, a2, b2, ...
const interleave = (a, b) => {
  const out = []
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (i < a.length) out.push(a[i])
    if (i < b.length) out.push(b[i])
  }
  return out
}

// Memoria: titolo -> id degli articoli più simili (una richiesta per titolo)
const similarCache = new Map()

async function fetchSimilarIds(lang, title) {
  const cacheKey = `${lang}:${title}`
  if (similarCache.has(cacheKey)) return similarCache.get(cacheKey)

  try {
    const params = new URLSearchParams({
      action: 'query',
      format: 'json',
      origin: '*',
      list: 'search',
      srsearch: `morelike:${title.replace(/\|/g, ' ')}`,
      srnamespace: '0',
      srlimit: String(BLOCK_SIMILAR),
      srprop: '', // ci servono solo gli id
    })
    const res = await fetch(`https://${lang}.wikipedia.org/w/api.php?${params}`)
    if (!res.ok) return []

    const data = await res.json()
    const ids = (data.query?.search ?? []).map((s) => s.pageid)
    similarCache.set(cacheKey, ids)
    return ids
  } catch (e) {
    console.error(e)
    return [] // non lo salviamo: al prossimo giro riproviamo
  }
}

// Insieme degli id da non mostrare: i dislike stessi + i loro "simili"
async function buildBlocklist(lang, dislikes) {
  const blocked = new Set(dislikes.map((d) => d.pageid))
  const recent = dislikes.slice(-BLOCK_SIMILAR) // solo gli ultimi N dislike
  const lists = await Promise.all(
    recent.map((d) => fetchSimilarIds(lang, d.title))
  )
  lists.flat().forEach((id) => blocked.add(id))
  return blocked
}

// Scarica un articolo casuale (senza filtri)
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

// Ricerca generica: restituisce articoli già nella forma che ArticleCard si aspetta
async function searchArticles(count, lang, search, { random = false, offset = 0 } = {}) {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    origin: '*', // necessario per CORS
    generator: 'search',
    gsrsearch: search,
    gsrnamespace: '0',
    gsrlimit: String(count * 2), // ne chiediamo di più: alcuni verranno scartati
    gsroffset: String(offset),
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
  if (random) params.set('gsrsort', 'random')

  const res = await fetch(`https://${lang}.wikipedia.org/w/api.php?${params}`)
  if (!res.ok) throw new Error(`Errore Wikipedia: ${res.status}`)

  const data = await res.json()
  if (data.error) throw new Error(data.error.info)

  // Con le chiavi numeriche l'ordine si perde: usiamo il campo "index"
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

// Articoli simili ai like dell'utente
async function fetchSimilar(count, lang, likedTitles, topicQuery) {
  const seeds = shuffle(likedTitles.slice(-RECENT_LIKES))
    .slice(0, MAX_SEEDS)
    .map((t) => t.replace(/\|/g, ' ')) // "|" è il separatore di morelike

  const base = `morelike:${seeds.join('|')}`
  const search = topicQuery ? `${base} articletopic:${topicQuery}` : base

  // Offset casuale: senza, usciremmo sempre i primi risultati più simili
  const offset = Math.floor(Math.random() * 30)
  let items = await searchArticles(count, lang, search, { offset })
  if (items.length === 0 && offset > 0) {
    items = await searchArticles(count, lang, search)
  }

  return items.map((a) => ({ ...a, forYou: true }))
}

// Articoli generici: casuali, filtrati per argomento se richiesto
async function fetchGeneral(count, lang, topicQuery) {
  if (count <= 0) return []

  if (topicQuery) {
    try {
      return await searchArticles(count, lang, `articletopic:${topicQuery}`, {
        random: true,
      })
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

// likedTitles: titoli dei like nella lingua attuale, dal più vecchio al più recente
// dislikes: [{ pageid, title }] nella lingua attuale, dal più vecchio al più recente
export async function fetchRandomArticles(
  count = 5,
  lang = 'it',
  topicQuery = '',
  likedTitles = [],
  dislikes = []
) {
  const likedSet = new Set(likedTitles)
  const blocked = await buildBlocklist(lang, dislikes)
  const keep = (a) => !likedSet.has(a.title) && !blocked.has(a.pageid)

  const nPersonal = likedTitles.length ? Math.ceil(count * PERSONAL_SHARE) : 0

  const [personal, general] = await Promise.all([
    nPersonal
      ? fetchSimilar(nPersonal, lang, likedTitles, topicQuery).catch((e) => {
          console.error(e)
          return []
        })
      : [],
    fetchGeneral(count - nPersonal, lang, topicQuery),
  ])

  // Se i "simili" sono meno del previsto, completiamo con articoli generici
  const missing = nPersonal - personal.length
  const extra = missing > 0 ? await fetchGeneral(missing, lang, topicQuery) : []

  return interleave(personal.filter(keep), [...general, ...extra].filter(keep))
}

// Articoli più letti di Wikipedia. I dati di oggi non sono pronti:
// proviamo ieri, poi i due giorni prima.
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
        // scartiamo pagina principale, pagine speciali o disambigue
        .filter((a) => a.type === 'standard' && a.pageid && a.extract)
        // Ordine originale per visualizzazioni, poi numerazione consecutiva
        .sort((a, b) => b.views - a.views)
        .map((a, i) => ({ ...a, rank: i + 1 }))

      if (items.length > 0) return items
    } catch (e) {
      console.error(e)
    }
  }
  return []
}