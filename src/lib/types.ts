export type Source = 'goodreads' | 'storygraph' | 'sample'

export interface Book {
  id: string
  title: string
  author: string
  isbn?: string
  pages?: number
  /** Year the book was read; null when the export has no read date. */
  year: number | null
  /** Set only for sample data; real files get genres from Open Library. */
  presetGenre?: string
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

export interface PagedBook {
  title: string
  pages: number
}

export interface Stats {
  bookCount: number
  authorCount: number
  pages: number
  booksWithoutPages: number
  genreCount: number
  /** How many books the genre figures are based on. */
  genreBasis: number
  genreCounts: Record<string, number>
  topGenre: Ranked | null
  topAuthor: Ranked | null
  longest: PagedBook | null
  shortest: PagedBook | null
  avgPages: number
}
