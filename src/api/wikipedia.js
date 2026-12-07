// Scarica un articolo casuale. Se è poco interessante (senza estratto,
// pagina di disambiguazione), ne chiede un altro.
export async function fetchRandomArticle(lang = 'it', maxTries = 5) {
  for (let i = 0; i < maxTries; i++) {
    const res = await fetch(
      `https://${lang}.wikipedia.org/api/rest_v1/page/random/summary`
    )
    if (!res.ok) throw new Error(`Wikipedia error: ${res.status}`)

    const data = await res.json()

    const isValid =
      data.type === 'standard' && data.extract && data.extract.length > 80

    if (isValid) return data
  }
  throw new Error('No valid article found after max tries')
}

// Scarica più articoli in parallelo (ci servirà nel passo 4)
export async function fetchRandomArticles(count = 5, lang = 'it') {
  const results = await Promise.allSettled(
    Array.from({ length: count }, () => fetchRandomArticle(lang))
  )
  return results.filter((r) => r.status === 'fulfilled').map((r) => r.value)
}