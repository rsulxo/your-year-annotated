import { lookupKey } from './openLibrary'
import type { Book, Library, Lookup, PagedBook, Period, Ranked, Stats } from './types'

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

export function computeStats(library: Library, period: Period, lookups: Record<string, Lookup>): Stats {
  const books = booksIn(library.books, period)
  const authors = new Map<string, number>()
  const authorPages = new Map<string, number>()
  const genres = new Map<string, number>()
  let pages = 0
  let paged = 0
  let longest: PagedBook | null = null
  let shortest: PagedBook | null = null

  for (const book of books) {
    const lookup = lookups[lookupKey(book)]
    // Exports with no page column (StoryGraph) fall back to Open Library's page count.
    const bookPages = book.pages ?? (library.hasPageColumn ? undefined : lookup?.pages)

    authors.set(book.author, (authors.get(book.author) ?? 0) + 1)
    if (bookPages) {
      pages += bookPages
      paged++
      authorPages.set(book.author, (authorPages.get(book.author) ?? 0) + bookPages)
      if (!longest || bookPages > longest.pages) longest = { title: book.title, pages: bookPages }
      if (!shortest || bookPages < shortest.pages) shortest = { title: book.title, pages: bookPages }
    }

    const genre = book.presetGenre ?? lookup?.genre
    if (genre) genres.set(genre, (genres.get(genre) ?? 0) + 1)
  }

  const genreBasis = [...genres.values()].reduce((a, b) => a + b, 0)
  return {
    bookCount: books.length,
    authorCount: authors.size,
    pages,
    booksWithoutPages: books.length - paged,
    genreCount: genres.size,
    genreBasis,
    genreCounts: Object.fromEntries(genres),
    topGenre: top(genres),
    topAuthor: top(authors, authorPages),
    longest,
    shortest: paged > 1 ? shortest : null,
    avgPages: paged ? pages / paged : 0,
  }
}
