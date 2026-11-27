import type { Stats } from './types'

export interface Personality {
  name: string
  blurb: string
  /** Optional second line, e.g. "Doorstopper edition". */
  edition?: string
}

interface Archetype extends Personality {
  genres: string[]
}

const ARCHETYPES: Archetype[] = [
  { name: 'The Escapist', blurb: 'Why stay in this world when there are maps in the front of the book?', genres: ['Fantasy'] },
  { name: 'The Futurist', blurb: 'Already living three centuries ahead and filing notes from orbit.', genres: ['Science Fiction'] },
  { name: 'The Hopeless Romantic', blurb: 'Will read 400 pages of yearning for one good confession.', genres: ['Romance'] },
  { name: 'The Armchair Detective', blurb: 'Had the culprit by chapter six. Kept reading to be sure.', genres: ['Mystery & Crime', 'Thriller', 'True Crime'] },
  { name: 'The Night Owl', blurb: 'Reads the scary ones with the lights off, on purpose.', genres: ['Horror'] },
  { name: 'The Time Traveller', blurb: 'Most at home in any century except this one.', genres: ['Historical Fiction', 'History'] },
  { name: 'The Old Soul', blurb: 'Dog-eared classics, underlined sentences, strong tea.', genres: ['Classics', 'Literary Fiction', 'Poetry', 'Short Stories', 'General Fiction'] },
  { name: 'The People Watcher', blurb: "Collects other people's lives one memoir at a time.", genres: ['Biography & Memoir'] },
  { name: 'The Curious Mind', blurb: 'Reads to answer one question and leaves with ten more.', genres: ['Science & Nature', 'Philosophy', 'Politics & Society', 'Travel', 'Food & Cooking', 'General Nonfiction'] },
  { name: 'The Self-Improver', blurb: 'Every book is a small renovation project on the self.', genres: ['Self-Help & Psychology', 'Business'] },
  { name: 'The Young at Heart', blurb: 'Knows the best stories were never just for kids.', genres: ['Young Adult', "Children's", 'Graphic Novels', 'Humour'] },
  { name: 'The Seeker', blurb: 'Reads for the questions that outlast the last page.', genres: ['Religion & Spirituality'] },
]

const OMNIVORE: Personality = {
  name: 'The Omnivore',
  blurb: 'No shelf is safe. Will read anything once, and usually twice.',
}

const UNCATALOGUED: Personality = {
  name: 'The Uncatalogued',
  blurb: 'The library could not file you under anything. Take it as a compliment.',
}

function edition(stats: Stats): string | undefined {
  if (stats.avgPages >= 450) return 'Doorstopper edition'
  if (stats.bookCount >= 50) return 'Speed-reader edition'
  if (stats.avgPages > 0 && stats.avgPages <= 200) return 'Pocket edition'
  return undefined
}

export function personalityFor(stats: Stats): Personality {
  if (!stats.genreBasis) return UNCATALOGUED

  let best: Archetype | null = null
  let bestScore = 0
  for (const a of ARCHETYPES) {
    const score = a.genres.reduce((sum, g) => sum + (stats.genreCounts[g] ?? 0), 0)
    if (score > bestScore) {
      best = a
      bestScore = score
    }
  }

  const wideAndEven = stats.genreCount >= 6 && bestScore / stats.genreBasis < 0.34
  const base: Personality = wideAndEven || !best ? OMNIVORE : { name: best.name, blurb: best.blurb }
  return { ...base, edition: edition(stats) }
}
