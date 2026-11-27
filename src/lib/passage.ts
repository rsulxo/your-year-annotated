import type { Personality } from './personality'
import type { ShelfBook, Stats } from './types'

/**
 * The reader's year written as a page from a novel, with the parts an annotator would mark:
 * each highlighted phrase carries a short note for the margin.
 */

export type Tint = 'butter' | 'pink' | 'lavender' | 'mint' | 'type'

export interface Mark {
  id: string
  /** The highlighted words. */
  text: string
  tint: Tint
  /** What has been scribbled beside it. */
  note: string
  /** Book titles are set in italics. */
  title?: boolean
}

export type Piece = string | Mark

export interface Paragraph {
  id: string
  pieces: Piece[]
}

export interface Passage {
  /** The chapter's subtitle, set by the reader type. */
  heading: string
  paragraphs: Paragraph[]
  marks: Mark[]
}

const num = (n: number) => n.toLocaleString('en-GB')
const plural = (n: number, word: string) => `${num(n)} ${word}${n === 1 ? '' : 's'}`
const clip = (text: string, max = 38) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text)

const HEADINGS: Record<string, string> = {
  'The Escapist': 'In which you leave the map behind',
  'The Futurist': 'In which you keep an eye on the horizon',
  'The Hopeless Romantic': 'In which it all works out in the end',
  'The Armchair Detective': 'In which nobody’s alibi is safe',
  'The Night Owl': 'In which the lamp stays on',
  'The Time Traveller': 'In which you visit other centuries',
  'The Old Soul': 'In which good sentences are read twice',
  'The People Watcher': 'In which you listen in on other lives',
  'The Curious Mind': 'In which a great many things are found out',
  'The Self-Improver': 'In which small improvements are made',
  'The Young at Heart': 'In which you read purely for fun',
  'The Seeker': 'In which the big questions are asked',
  'The Omnivore': 'In which you try a bit of everything',
  'The Uncatalogued': 'In which you refuse to be pinned down',
  'The Speed Demon': 'In which you do not slow down',
  'The Binger': 'In which it all happens at once',
  'The Chunky Book Champion': 'In which the books are very long',
  'The Generous Critic': 'In which the stars are handed out freely',
  'The Tough Crowd': 'In which every star is hard won',
  'The Steady Turner': 'In which a page is turned every day',
}

/** Days of the year gone so far, so a pace worked out in November is not measured against December. */
function daysSoFar(year: number, now: Date): number {
  if (now.getFullYear() !== year) return 365
  return Math.max(1, Math.ceil((now.getTime() - new Date(year, 0, 1).getTime()) / 86_400_000))
}

export function passageFor(stats: Stats, personality: Personality, year: number, now = new Date()): Passage {
  const marks: Mark[] = []
  const mark = (id: string, text: string, tint: Tint, note: string, title = false): Mark => {
    const m = { id, text, tint, note, title }
    marks.push(m)
    return m
  }
  const paragraphs: Paragraph[] = []
  const days = daysSoFar(year, now)

  // 1. The size of the year.
  const pace = days / stats.bookCount
  const opening: Piece[] = [
    'It was a year of ',
    mark('books', plural(stats.bookCount, 'book'), 'butter', stats.bookCount === 1 ? 'one still counts' : pace < 2 ? 'nearly one a day?!' : `a book every ${Math.round(pace)} days or so`),
    '.',
  ]
  const authorNote =
    stats.topAuthor && stats.topAuthor.count > 1
      ? `${stats.topAuthor.name}, ${stats.topAuthor.count} times!`
      : stats.authorCount === stats.bookCount && stats.bookCount > 1
        ? 'never the same one twice'
        : 'good company'
  const authors = mark('authors', plural(stats.authorCount, 'author'), 'butter', authorNote)
  if (stats.pages) {
    const without = stats.booksWithoutPages ? ` (${stats.booksWithoutPages} had no page count)` : ''
    opening.push(
      ' You turned ',
      mark('pages', `${num(stats.pages)} pages`, 'butter', `about ${num(Math.round(stats.pages / days))} pages a day${without}`),
      ' to get through them, and kept company with ',
      authors,
      ' along the way.',
    )
  } else {
    opening.push(' You kept company with ', authors, ' along the way.')
  }
  paragraphs.push({ id: 'year', pieces: opening })

  // 2. Where and when.
  const where: Piece[] = []
  if (stats.topGenre) {
    const { name, count } = stats.topGenre
    const genre = mark('genre', name, 'lavender', `${count} of the ${stats.genreBasis} books we could place`)
    // "Most" only when the top genre really was most of the year.
    if (count / stats.genreBasis >= 0.4) where.push('Most of that time was spent in ', genre)
    else where.push(genre, ' came up more than anything else')
  }
  if (stats.busiestMonth) {
    const { name, count } = stats.busiestMonth
    const month = mark('month', name, 'lavender', count > 1 ? `${count} books finished that month` : 'a good month')
    if (where.length) where.push(', and ', month, ' was when nobody could reach you.')
    else where.push(month, ' was when nobody could reach you.')
  } else if (where.length) {
    where.push('.')
  }
  if (where.length) paragraphs.push({ id: 'where', pieces: where })

  // 3. The books that stood out.
  const { longest, favourite } = stats
  const stars = (rating: number) => (rating === 5 ? 'five stars. no notes.' : `${rating} stars, the best of the year`)
  const stood: Piece[] = []
  if (longest?.pages && favourite && longest.title === favourite.title) {
    stood.push(
      'The longest road was ',
      mark('longest', clip(longest.title), 'pink', `${num(longest.pages)} pages and ${favourite.rating} stars`, true),
      ', and it was also the one you loved best.',
    )
  } else {
    if (longest?.pages) stood.push('The longest road was ', mark('longest', clip(longest.title), 'pink', `${num(longest.pages)} pages. arms still aching`, true))
    if (favourite) {
      const loved = mark('favourite', clip(favourite.title), 'pink', stars(favourite.rating), true)
      if (stood.length) stood.push(', and the one you’d press into a stranger’s hands was ', loved, '.')
      else stood.push('The one you’d press into a stranger’s hands was ', loved, '.')
    } else if (stood.length) {
      stood.push('.')
    }
  }
  if (stood.length) paragraphs.push({ id: 'stood', pieces: stood })

  // 4. Habits, where the file has something to say about them.
  const habits: Piece[] = []
  if (stats.ratedCount >= 3) {
    const verdict = stats.avgRating >= 4.2 ? 'soft touch' : stats.avgRating < 3.2 ? 'hard to please' : 'fair, on the whole'
    habits.push('You handed out ', mark('rating', `${stats.avgRating.toFixed(1)} stars`, 'mint', verdict), ' on average.')
  }
  if (stats.finishedAnyway) {
    const { title, rating } = stats.finishedAnyway
    if (habits.length) habits.push(' ')
    habits.push(mark('anyway', clip(title), 'mint', `${rating} star${rating === 1 ? '' : 's'}. stubborn.`, true), ' was not for you, and you finished it anyway.')
  }
  if (stats.droughtDays && stats.droughtDays >= 21) {
    if (habits.length) habits.push(' ')
    habits.push('There were ', mark('drought', `${stats.droughtDays} days`, 'mint', 'happens to the best of us'), ' when nothing got finished at all, and then the reading came back, as it does.')
  }
  if (habits.length) paragraphs.push({ id: 'habits', pieces: habits })

  // 5. The reader type.
  const { main, habit } = personality
  const type = mark('type', main.name, 'type', main.line)
  const last: Piece[] =
    main.name === 'The Uncatalogued'
      ? ['Anyone reading over your shoulder would have struggled to place you: ', type, '.']
      : ['Anyone reading over your shoulder would have known you at once: ', type, '.']
  if (habit) last.push(' And, on the evidence, ', mark('habit', habit.name, 'type', habit.line), ' too.')
  paragraphs.push({ id: 'type', pieces: last })

  return { heading: HEADINGS[main.name] ?? 'In which a year is spent reading', paragraphs, marks }
}

export interface GenreTab {
  genre: string
  count: number
  titles: string[]
}

/** The tab key: the reader's most-read genres, each with the books filed under it. */
export function tabsFor(books: ShelfBook[], max = 4): GenreTab[] {
  const byGenre = new Map<string, string[]>()
  for (const b of books) {
    if (!b.genre) continue
    byGenre.set(b.genre, [...(byGenre.get(b.genre) ?? []), b.title])
  }
  return [...byGenre.entries()]
    .map(([genre, titles]) => ({ genre, count: titles.length, titles }))
    .sort((a, b) => b.count - a.count || a.genre.localeCompare(b.genre))
    .slice(0, max)
}
