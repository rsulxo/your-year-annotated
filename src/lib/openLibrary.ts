import { classify } from './genres'
import type { Book, Lookup } from './types'

const CACHE_KEY = 'book-wrapped:lookups:v1'
const CONCURRENCY = 4
const FIELDS = 'subject,number_of_pages_median'

export const lookupKey = (b: Book) => b.isbn || `${b.title}|${b.author}`.toLowerCase()

export function loadCache(): Record<string, Lookup> {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) ?? '{}')
  } catch {
    return {}
  }
}

function saveCache(cache: Record<string, Lookup>) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache))
  } catch {
    // Storage full or blocked: the app still works, it just looks books up again next time.
  }
}

interface Doc {
  subject?: string[]
  number_of_pages_median?: number
}

async function search(query: string, signal: AbortSignal): Promise<Doc | null> {
  const res = await fetch(`https://openlibrary.org/search.json?${query}&fields=${FIELDS}&limit=1`, { signal })
  if (!res.ok) throw new Error(`Open Library ${res.status}`)
  const json = (await res.json()) as { docs?: Doc[] }
  return json.docs?.[0] ?? null
}

async function lookupOne(book: Book, signal: AbortSignal): Promise<Lookup> {
  const queries: string[] = []
  if (book.isbn) queries.push(`isbn=${book.isbn}`)
  const byTitle = (title: string) => `title=${encodeURIComponent(title)}&author=${encodeURIComponent(book.author)}`
  queries.push(byTitle(book.title))
  // Subtitles often stop a match: "Sapiens: A Brief History of Humankind" -> "Sapiens".
  const short = book.title.split(/[:(]/)[0].trim()
  if (short && short !== book.title) queries.push(byTitle(short))

  let pages: number | undefined
  for (const q of queries) {
    const doc = await search(q, signal)
    if (!doc) continue
    pages ??= doc.number_of_pages_median
    const genre = classify(doc.subject ?? [])
    if (genre) return { genre, pages }
  }
  return { genre: null, pages }
}

/**
 * Look up every book not already cached. Resolves with the full cache.
 * Failed requests are not cached, so they are retried on the next run.
 */
export async function lookupBooks(
  books: Book[],
  onProgress: (done: number, total: number) => void,
  signal: AbortSignal,
): Promise<Record<string, Lookup>> {
  const cache = loadCache()
  const todo = books.filter((b) => !b.presetGenre && !(lookupKey(b) in cache))
  let done = 0
  let next = 0
  onProgress(0, todo.length)

  const worker = async () => {
    while (next < todo.length && !signal.aborted) {
      const book = todo[next++]
      try {
        cache[lookupKey(book)] = await lookupOne(book, signal)
      } catch {
        // Offline or rate-limited: leave this book out of the genre figures.
      }
      done++
      if (!signal.aborted) onProgress(done, todo.length)
      if (done % 10 === 0) saveCache(cache)
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker))
  saveCache(cache)
  return cache
}

const COVER_KEY = 'book-wrapped:covers:v1'

/** Find a cover image for one book. Resolves with an image URL, or null if Open Library has none. */
export async function findCover(title: string, author: string, signal: AbortSignal): Promise<string | null> {
  const key = `${title}|${author}`.toLowerCase()
  let cache: Record<string, number> = {}
  try {
    cache = JSON.parse(localStorage.getItem(COVER_KEY) ?? '{}')
  } catch {
    // No storage: just look it up.
  }
  const url = (id: number) => (id ? `https://covers.openlibrary.org/b/id/${id}-L.jpg` : null)
  if (key in cache) return url(cache[key])

  const short = title.split(/[:(]/)[0].trim()
  for (const t of short && short !== title ? [title, short] : [title]) {
    const res = await fetch(
      `https://openlibrary.org/search.json?title=${encodeURIComponent(t)}&author=${encodeURIComponent(author)}&fields=cover_i&limit=5`,
      { signal },
    )
    if (!res.ok) return null
    const json = (await res.json()) as { docs?: { cover_i?: number }[] }
    const id = json.docs?.find((d) => d.cover_i)?.cover_i
    if (id) {
      cache[key] = id
      try {
        localStorage.setItem(COVER_KEY, JSON.stringify(cache))
      } catch {
        // Storage full or blocked.
      }
      return url(id)
    }
  }
  return null
}
