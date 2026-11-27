import { personalityFor, type Personality } from '../lib/personality'
import type { Stats } from '../lib/types'

/** Stats with nothing in them; each case below fills in just enough to trigger one type. */
const blank = (over: Partial<Stats>): Stats => ({
  bookCount: 5,
  authorCount: 5,
  pages: 1500,
  booksWithoutPages: 0,
  avgPages: 300,
  chunkyCount: 0,
  items: [],
  longest: null,
  genreCount: 0,
  genreBasis: 0,
  genreCounts: {},
  topGenre: null,
  topAuthor: null,
  ratedCount: 0,
  avgRating: 0,
  favourite: null,
  finishedAnyway: null,
  monthCounts: [],
  busiestMonth: null,
  droughtDays: null,
  ...over,
})

const oneGenre = (genre: string) => blank({ genreCounts: { [genre]: 5 }, genreBasis: 5, genreCount: 1 })

const GENRE_CASES = [
  'Fantasy', 'Science Fiction', 'Romance', 'Mystery & Crime', 'Horror', 'Historical Fiction',
  'Classics', 'Biography & Memoir', 'Science & Nature', 'Business', 'Young Adult', 'Religion & Spirituality',
]

const HABIT_CASES: Partial<Stats>[] = [
  { bookCount: 50 },
  { monthCounts: [4, 1, 0, 0, 0, 0] },
  { chunkyCount: 3 },
  { ratedCount: 3, avgRating: 4.5 },
  { ratedCount: 3, avgRating: 2.5 },
  { bookCount: 12, monthCounts: Array(12).fill(1) },
]

/** One personality per reader type: 14 genre types and 6 habit types (as the headline). */
export function everyType(): Personality[] {
  const omnivore = blank({
    genreCounts: { Fantasy: 1, Romance: 1, Horror: 1, Business: 1, 'Young Adult': 1, Classics: 1 },
    genreBasis: 6,
    genreCount: 6,
  })
  return [
    ...GENRE_CASES.map((g) => personalityFor(oneGenre(g))),
    personalityFor(omnivore),
    personalityFor(blank({})),
    ...HABIT_CASES.map((h) => personalityFor(blank(h))),
  ]
}

/** The same genre types, each paired with every habit, to find the worst-fitting combination. */
export function everyPairing(): Personality[] {
  return GENRE_CASES.flatMap((g) => HABIT_CASES.map((h) => personalityFor({ ...oneGenre(g), ...h })))
}
