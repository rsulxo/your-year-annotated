export type Source = 'goodreads' | 'storygraph' | 'sample'

export interface Book {
  id: string
  title: string
  author: string
  isbn?: string
  pages?: number
  /** The reader's own rating out of 5; undefined when unrated. */
  rating?: number
  /** Year the book was finished; null when the export has no read date. */
  year: number | null
  month?: number
  day?: number
  /** Set only for sample data; real files get genres from Open Library. */
  presetGenre?: string
}

/** A book as the story shows it, with genre and pages already resolved. */
export interface ShelfBook {
  id: string
  title: string
  author: string
  pages?: number
  rating?: number
  genre?: string
  month?: number
}

export interface Library {
  source: Source
  /** False when the export has no page-count column (StoryGraph). */
  hasPageColumn: boolean
  books: Book[]
}

export interface Lookup {
  genre: string | null
  pages?: number
}

export type Period = number | 'all'

export interface Ranked {
  name: string
  count: number
}

export interface Item {
  title: string
  pages?: number
}

export interface RatedBook {
  title: string
  rating: number
}

export interface Stats {
  bookCount: number
  authorCount: number
  pages: number
  booksWithoutPages: number
  avgPages: number
  /** Books of 500 pages or more. */
  chunkyCount: number
  /** Every book in the period, in the order it was finished. */
  items: Item[]
  longest: Item | null

  genreCount: number
  /** How many books the genre figures are based on. */
  genreBasis: number
  genreCounts: Record<string, number>
  topGenre: Ranked | null
  topAuthor: Ranked | null

  ratedCount: number
  avgRating: number
  favourite: RatedBook | null
  /** Lowest-rated book (2 stars or fewer) that was still finished. */
  finishedAnyway: RatedBook | null

  /** Books finished in each month of the period; empty for "all time". */
  monthCounts: number[]
  busiestMonth: Ranked | null
  /** Longest gap in days between two finished books. */
  droughtDays: number | null
}
