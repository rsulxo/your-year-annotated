import { lookupKey } from './openLibrary'
import type { Book, Item, Library, Lookup, Period, Ranked, RatedBook, ShelfBook, Stats } from './types'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DAY = 86_400_000

export function yearsIn(books: Book[]): number[] {
  return [...new Set(books.map((b) => b.year).filter((y): y is number => y !== null))].sort((a, b) => b - a)
}

export function booksIn(books: Book[], period: Period): Book[] {
  return period === 'all' ? books : books.filter((b) => b.year === period)
}

function top(counts: Map<string, number>, tiebreak?: Map<string, number>): Ranked | null {
  let best: Ranked | null = null
  for (const [name, count] of counts) {
    const better =
      !best ||
      count > best.count ||
      (count === best.count && (tiebreak?.get(name) ?? 0) > (tiebreak?.get(best.name) ?? 0))
    if (better) best = { name, count }
  }
  return best
}

/** Sort key that puts undated books last. */
const when = (b: Book) => (b.year ?? 9999) * 10_000 + (b.month ?? 99) * 100 + (b.day ?? 99)

/** The period's books in the order they were finished, with genre and pages filled in. */
export function shelfBooks(library: Library, period: Period, lookups: Record<string, Lookup>): ShelfBook[] {
  return booksIn(library.books, period)
    .sort((a, b) => when(a) - when(b))
    .map((b) => {
      const lookup = lookups[lookupKey(b)]
      return {
        id: b.id,
        title: b.title,
        author: b.author,
        pages: b.pages ?? (library.hasPageColumn ? undefined : lookup?.pages),
        rating: b.rating,
        genre: b.presetGenre ?? lookup?.genre ?? undefined,
        month: b.month,
      }
    })
}

export function computeStats(library: Library, period: Period, lookups: Record<string, Lookup>, now = new Date()): Stats {
  const books = booksIn(library.books, period).sort((a, b) => when(a) - when(b))
  const authors = new Map<string, number>()
  const authorPages = new Map<string, number>()
  const genres = new Map<string, number>()
  const months = new Map<string, number>()
  const items: Item[] = []
  const days: number[] = []
  let pages = 0
  let paged = 0
  let chunkyCount = 0
  let ratingSum = 0
  let ratedCount = 0
  let longest: Item | null = null
  let favourite: (RatedBook & { pages: number }) | null = null
  let lowest: RatedBook | null = null

  for (const book of books) {
    const lookup = lookups[lookupKey(book)]
    // Exports with no page column (StoryGraph) fall back to Open Library's page count.
    const bookPages = book.pages ?? (library.hasPageColumn ? undefined : lookup?.pages)
    items.push({ title: book.title, pages: bookPages })

    authors.set(book.author, (authors.get(book.author) ?? 0) + 1)
    if (bookPages) {
      pages += bookPages
      paged++
      if (bookPages >= 500) chunkyCount++
      authorPages.set(book.author, (authorPages.get(book.author) ?? 0) + bookPages)
      if (!longest || bookPages > (longest.pages ?? 0)) longest = { title: book.title, pages: bookPages }
    }

    if (book.rating) {
      ratingSum += book.rating
      ratedCount++
      const better = !favourite || book.rating > favourite.rating || (book.rating === favourite.rating && (bookPages ?? 0) > favourite.pages)
      if (better) favourite = { title: book.title, rating: book.rating, pages: bookPages ?? 0 }
      if (!lowest || book.rating < lowest.rating) lowest = { title: book.title, rating: book.rating }
    }

    if (book.year && book.month) {
      const key = `${book.year}-${book.month}`
      months.set(key, (months.get(key) ?? 0) + 1)
      if (book.day) days.push(Date.UTC(book.year, book.month - 1, book.day))
    }

    const genre = book.presetGenre ?? lookup?.genre
    if (genre) genres.set(genre, (genres.get(genre) ?? 0) + 1)
  }

  // Months of the chosen year so far, including the empty ones.
  let monthCounts: number[] = []
  if (period !== 'all' && months.size) {
    const elapsed = period === now.getFullYear() ? now.getMonth() + 1 : 12
    monthCounts = Array.from({ length: elapsed }, (_, i) => months.get(`${period}-${i + 1}`) ?? 0)
  }

  const busiest = top(months)
  let busiestMonth: Ranked | null = null
  if (busiest && months.size > 1) {
    const [y, m] = busiest.name.split('-').map(Number)
    busiestMonth = { name: period === 'all' ? `${MONTHS[m - 1].slice(0, 3)} ${y}` : MONTHS[m - 1], count: busiest.count }
  }

  let droughtDays: number | null = null
  for (let i = 1; i < days.length; i++) {
    const gap = Math.round((days[i] - days[i - 1]) / DAY)
    if (gap >= 14 && gap > (droughtDays ?? 0)) droughtDays = gap
  }

  const genreBasis = [...genres.values()].reduce((a, b) => a + b, 0)
  const fav = favourite as (RatedBook & { pages: number }) | null
  const low = lowest as RatedBook | null
  return {
    bookCount: books.length,
    authorCount: authors.size,
    pages,
    booksWithoutPages: books.length - paged,
    avgPages: paged ? pages / paged : 0,
    chunkyCount,
    items,
    longest,
    genreCount: genres.size,
    genreBasis,
    genreCounts: Object.fromEntries(genres),
    topGenre: top(genres),
    topAuthor: top(authors, authorPages),
    ratedCount,
    avgRating: ratedCount ? ratingSum / ratedCount : 0,
    favourite: fav ? { title: fav.title, rating: fav.rating } : null,
    finishedAnyway: low && low.rating <= 2 && low.title !== fav?.title ? low : null,
    monthCounts,
    busiestMonth,
    droughtDays,
  }
}
