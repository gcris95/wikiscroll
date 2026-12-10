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

// ---- Lo sapevi che (Wikipedia italiana) ----
const DYK_CATEGORY = 'Categoria:Voci pubblicate nella rubrica Lo sapevi che'
const DYK_CACHE_KEY = 'wikiscroll:dyk-titles'
const DYK_TTL = 30 * 86_400_000 // l'elenco si aggiorna una volta ogni 30 giorni

// Scarica i titoli di tutte le voci pubblicate nella rubrica (con cache)
async function loadDykTitles() {
  try {
    const cached = JSON.parse(localStorage.getItem(DYK_CACHE_KEY))
    if (cached && Date.now() - cached.t < DYK_TTL && cached.titles?.length) {
      return cached.titles
    }
  } catch {
    /* cache assente o rovinata: si riscarica */
  }

  const titles = new Set()
  let cont = {}

  for (let i = 0; i < 30; i++) {
    // limite di sicurezza: al massimo 30 richieste da 500 titoli
    const params = new URLSearchParams({
      action: 'query',
      format: 'json',
      origin: '*',
      list: 'categorymembers',
      cmtitle: DYK_CATEGORY,
      cmnamespace: '0|1', // voci e pagine di discussione
      cmlimit: '500',
      ...cont,
    })

    const res = await fetch(`https://it.wikipedia.org/w/api.php?${params}`)
    if (!res.ok) throw new Error(`Errore Wikipedia: ${res.status}`)

    const data = await res.json()
    if (data.error) throw new Error(data.error.info)

    for (const m of data.query?.categorymembers ?? []) {
      // se la categoria contiene le pagine di discussione, togliamo "Discussione:"
      titles.add(m.ns === 1 ? m.title.replace(/^[^:]+:/, '') : m.title)
    }

    if (!data.continue) break
    cont = data.continue
  }

  if (titles.size === 0) throw new Error('Categoria vuota o non trovata')

  const list = [...titles]
  try {
    localStorage.setItem(DYK_CACHE_KEY, JSON.stringify({ t: Date.now(), titles: list }))
  } catch {
    /* storage pieno o bloccato: ignoriamo */
  }
  return list
}

let currentBlurbs = null // promessa con la mappa titolo -> testo
const SLOTS = 31

const titleFromHref = (href) => {
  try {
    const url = new URL(href, 'https://it.wikipedia.org')
    if (!url.pathname.startsWith('/wiki/')) return null
    return decodeURIComponent(url.pathname.slice(6)).replace(/_/g, ' ')
  } catch {
    return null
  }
}

// Rende i 31 modelli "Pagina principale/Sapevi/N" in una sola richiesta
// e ne ricava, per ciascuno, il titolo della voce e il testo.
async function fetchCurrentBlurbs() {
  const map = new Map()
  try {
    // Un blocco per modello: così sappiamo dove finisce uno e inizia l'altro
    const wikitext = Array.from(
      { length: SLOTS },
      (_, i) =>
        `<div data-slot="${i + 1}">\n{{Pagina principale/Sapevi/${i + 1}}}\n</div>`
    ).join('\n')

    const params = new URLSearchParams({
      action: 'parse',
      contentmodel: 'wikitext',
      text: wikitext,
      prop: 'text',
      format: 'json',
      formatversion: '2',
      disablelimitreport: '1',
      origin: '*',
    })

    const res = await fetch(`https://it.wikipedia.org/w/api.php?${params}`)
    if (!res.ok) return map

    const data = await res.json()
    const doc = new DOMParser().parseFromString(data.parse?.text ?? '', 'text/html')

    let firstFailure = null

    for (const slot of doc.querySelectorAll('[data-slot]')) {
      // Via immagini, didascalie, note e stili: resta solo il testo
      slot
        .querySelectorAll(
          'img, figure, figcaption, .thumb, .thumbcaption, sup.reference, style, script'
        )
        .forEach((n) => n.remove())

      // La voce: il link "Leggi la voce", altrimenti il primo link in grassetto
      const links = [...slot.querySelectorAll('a')]
      const link =
        links.find((a) => /^Leggi la voce/i.test(a.textContent.trim())) ??
        slot.querySelector('b a, strong a')
      const title = link ? titleFromHref(link.getAttribute('href')) : null

      // Il testo: tutto fino a "Leggi la voce · Proponi un'altra voce"
      let text = slot.textContent.replace(/\s+/g, ' ').trim()
      const cut = text.search(/Leggi la voce/i)
      if (cut > 0) text = text.slice(0, cut).trim()

      if (title && text.length > 40) map.set(title, text)
      else firstFailure ??= slot.innerHTML.slice(0, 800)
    }
    if (map.size < SLOTS && firstFailure) {
      console.warn('did you know: unrecognizable block:', firstFailure)
    }
  } catch (e) {
    console.error(e)
  }
  return map
}

// Una sola richiesta per sessione
const getCurrentBlurbs = () => (currentBlurbs ??= fetchCurrentBlurbs())

// Coda mescolata: ogni titolo esce una volta, poi si rimescola.
// Le voci in rotazione sono sempre incluse, anche se mancassero dalla categoria.
let dykQueue = []

async function nextDykTitles(n) {
  if (dykQueue.length < n) {
    const [all, current] = await Promise.all([
      loadDykTitles().catch((e) => {
        console.error(e)
        return []
      }),
      getCurrentBlurbs(),
    ])
    const pool = new Set([...all, ...current.keys()])
    dykQueue = [...dykQueue, ...shuffle([...pool])]
  }
  return dykQueue.splice(0, n)
}

// Dettagli di più articoli a partire dai titoli, in una sola richiesta.
// Se esiste il testo originale della curiosità, sostituisce l'estratto.
async function fetchByTitles(titles, blurbs = new Map()) {
  if (titles.length === 0) return []

  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    origin: '*',
    titles: titles.join('|'),
    redirects: '1', // segue gli spostamenti di pagina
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

  const res = await fetch(`https://it.wikipedia.org/w/api.php?${params}`)
  if (!res.ok) throw new Error(`Errore Wikipedia: ${res.status}`)

  const data = await res.json()
  if (data.error) throw new Error(data.error.info)

  // titolo finale -> titolo richiesto (normalizzazioni e redirect)
  const origin = new Map()
  for (const r of [
    ...(data.query?.normalized ?? []),
    ...(data.query?.redirects ?? []),
  ]) {
    origin.set(r.to, r.from)
  }
  const blurbFor = (t) =>
    blurbs.get(t) ?? blurbs.get(origin.get(t)) ?? blurbs.get(origin.get(origin.get(t)))

  return Object.values(data.query?.pages ?? {})
    .filter((p) => p.pageid && p.extract && p.extract.length > 80) // scarta pagine inesistenti
    .map((p) => {
      const blurb = blurbFor(p.title)
      return {
        pageid: p.pageid,
        title: p.title,
        description: p.description,
        extract: blurb ?? p.extract,
        thumbnail: p.thumbnail ? { source: p.thumbnail.source } : undefined,
        content_urls: { desktop: { page: p.fullurl } },
        dyk: blurb ? 'current' : 'archive', // per il badge nella card
      }
    })
}

export async function fetchDidYouKnow(count = 5) {
  try {
    const blurbs = await getCurrentBlurbs()
    // Qualche titolo può non esistere più: riproviamo con altri
    for (let attempt = 0; attempt < 3; attempt++) {
      const titles = await nextDykTitles(count)
      const items = await fetchByTitles(titles, blurbs)
      if (items.length > 0) return items
    }
  } catch (e) {
    console.error(e)
  }
  return []
}