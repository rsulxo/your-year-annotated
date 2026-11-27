import type { Stats } from './types'

export interface Trait {
  name: string
  /** One playful line, printed on the receipt. */
  line: string
  /** What the type means, shown in the explainer under the receipt. */
  meaning: string
  /** The evidence from this reader's own numbers. */
  why: string
  /** Genres that make up this type; absent for habit types and The Omnivore. */
  genres?: string[]
}

export interface Personality {
  /** The headline type on the stamp. */
  main: Trait
  /** A second type from reading habits, when the main one comes from genres. */
  habit?: Trait
}

interface Archetype {
  name: string
  line: string
  meaning: string
  genres: string[]
}

const ARCHETYPES: Archetype[] = [
  {
    name: 'The Escapist',
    line: 'Why stay in this world when there are maps in the front of the book?',
    meaning: 'Escapists read to leave. You want invented worlds with their own rules, histories and maps, and the further a story is from an ordinary Tuesday, the better it works on you.',
    genres: ['Fantasy'],
  },
  {
    name: 'The Futurist',
    line: 'Already living three centuries ahead and filing notes from orbit.',
    meaning: 'Futurists read to ask "what if?". You like big ideas pushed to their limits: new technology, other planets, societies that went a different way.',
    genres: ['Science Fiction'],
  },
  {
    name: 'The Hopeless Romantic',
    line: 'Will read 400 pages of yearning for one good confession.',
    meaning: 'Hopeless Romantics read for the feeling. You are here for the slow burn, the almost-kiss and the ending where it all works out, and you would not skip a page of it.',
    genres: ['Romance'],
  },
  {
    name: 'The Armchair Detective',
    line: 'Had the culprit by chapter six. Kept reading to be sure.',
    meaning: 'Armchair Detectives read to solve. You collect clues, distrust every alibi and enjoy being fooled almost as much as being right.',
    genres: ['Mystery & Crime', 'Thriller', 'True Crime'],
  },
  {
    name: 'The Night Owl',
    line: 'Reads the scary ones with the lights off, on purpose.',
    meaning: 'Night Owls read for the shiver. You like dread that builds slowly and the kind of story that makes the hallway look different afterwards.',
    genres: ['Horror'],
  },
  {
    name: 'The Time Traveller',
    line: 'Most at home in any century except this one.',
    meaning: 'Time Travellers read to visit the past. Courts, wars, old cities and the people who lived through them are where you feel most at home.',
    genres: ['Historical Fiction', 'History'],
  },
  {
    name: 'The Old Soul',
    line: 'Dog-eared classics, underlined sentences, strong tea.',
    meaning: 'Old Souls read for the writing itself. You go for classics and literary fiction, linger on a good sentence and care more about how a story is told than how fast it moves.',
    genres: ['Classics', 'Literary Fiction', 'Poetry', 'Short Stories', 'General Fiction'],
  },
  {
    name: 'The People Watcher',
    line: "Collects other people's lives one memoir at a time.",
    meaning: 'People Watchers read real lives. Memoirs and biographies let you sit inside someone else\'s decisions, and you find true stories stranger and better than invented ones.',
    genres: ['Biography & Memoir'],
  },
  {
    name: 'The Curious Mind',
    line: 'Reads to answer one question and leaves with ten more.',
    meaning: 'Curious Minds read to understand how things work. Science, ideas, society, the wider world: you finish a book knowing more and wanting the next one.',
    genres: ['Science & Nature', 'Philosophy', 'Politics & Society', 'Travel', 'Food & Cooking', 'General Nonfiction'],
  },
  {
    name: 'The Self-Improver',
    line: 'Every book is a small renovation project on the self.',
    meaning: 'Self-Improvers read to get better at something. Habits, work, money, the mind: you want a book to leave you with something to try on Monday.',
    genres: ['Self-Help & Psychology', 'Business'],
  },
  {
    name: 'The Young at Heart',
    line: 'Knows the best stories were never just for kids.',
    meaning: 'The Young at Heart read for wonder and fun. Young adult, graphic novels, comedy and children\'s classics: you never accepted that these were only for one age.',
    genres: ['Young Adult', "Children's", 'Graphic Novels', 'Humour'],
  },
  {
    name: 'The Seeker',
    line: 'Reads for the questions that outlast the last page.',
    meaning: 'Seekers read for meaning. Faith, purpose and how to live are the questions you keep returning to, and you read slowly because of it.',
    genres: ['Religion & Spirituality'],
  },
]

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

function genreTrait(stats: Stats): Trait | null {
  if (!stats.genreBasis) return null

  let best: Archetype | null = null
  let bestScore = 0
  for (const a of ARCHETYPES) {
    const score = a.genres.reduce((sum, g) => sum + (stats.genreCounts[g] ?? 0), 0)
    if (score > bestScore) {
      best = a
      bestScore = score
    }
  }
  if (!best) return null

  if (stats.genreCount >= 6 && bestScore / stats.genreBasis < 0.34) {
    return {
      name: 'The Omnivore',
      line: 'No shelf is safe. Will read anything once, and usually twice.',
      meaning: 'Omnivores refuse to pick a lane. You move between genres without a favourite, and your next book rarely looks like your last.',
      why: `Your books spread across ${stats.genreCount} genres and none of them made up more than a third.`,
    }
  }

  const shelves = best.genres.filter((g) => stats.genreCounts[g])
  return {
    name: best.name,
    line: best.line,
    meaning: best.meaning,
    why: `${bestScore} of your ${plural(stats.genreBasis, 'book')} with a known genre ${bestScore === 1 ? 'was' : 'were'} ${shelves.join(', ')}.`,
    genres: best.genres,
  }
}

function habitTrait(stats: Stats): Trait | null {
  const months = [...stats.monthCounts].sort((a, b) => b - a)
  const rating = stats.avgRating.toFixed(1)

  if (stats.bookCount >= 50) {
    return {
      name: 'The Speed Demon',
      line: 'Finishes a book in the time it takes others to pick one.',
      meaning: 'Speed Demons get through 50 or more books in a year. That is about one a week, every week.',
      why: `You finished ${stats.bookCount} books.`,
    }
  }
  if (stats.bookCount >= 4 && months.length > 1 && months[0] >= 3 && months[0] >= 2 * months[1]) {
    return {
      name: 'The Binger',
      line: 'Nothing for weeks, then an entire shelf in one go.',
      meaning: 'Bingers read in bursts. One month towers over the rest, usually when a series took hold or a holiday arrived.',
      why: `${stats.busiestMonth?.name ?? 'Your busiest month'} had ${months[0]} books, at least double any other month.`,
    }
  }
  if (stats.chunkyCount >= 3 && stats.chunkyCount / stats.bookCount >= 0.3) {
    return {
      name: 'The Chunky Book Champion',
      line: 'If it cannot double as a doorstop, is it even a book?',
      meaning: 'Chunky Book Champions pick the long ones on purpose. A page count over 500 is an invitation to you.',
      why: `${stats.chunkyCount} of your ${stats.bookCount} books ran past 500 pages.`,
    }
  }
  if (stats.ratedCount >= 3 && stats.avgRating >= 4.2) {
    return {
      name: 'The Generous Critic',
      line: 'Five stars. Five stars. Oh, this one? Five stars.',
      meaning: 'Generous Critics love most of what they read. Either you choose very well or you forgive very easily, and both are good qualities.',
      why: `Your average rating was ${rating} out of 5.`,
    }
  }
  if (stats.ratedCount >= 3 && stats.avgRating < 3.2) {
    return {
      name: 'The Tough Crowd',
      line: 'A three-star review from you is a standing ovation.',
      meaning: 'Tough Crowds make a book earn its stars. High ratings from you are rare, so they mean something.',
      why: `Your average rating was ${rating} out of 5.`,
    }
  }
  const active = months.filter((n) => n > 0).length
  if (months.length >= 6 && active / months.length >= 0.8 && months[0] <= 2 * (stats.bookCount / months.length)) {
    return {
      name: 'The Steady Turner',
      line: 'A few pages every day. The tortoise had it right.',
      meaning: 'Steady Turners read at an even pace all year, with no slumps and no binges.',
      why: `You finished a book in ${active} of ${months.length} months.`,
    }
  }
  return null
}

const UNCATALOGUED: Trait = {
  name: 'The Uncatalogued',
  line: 'Our systems could not file you under anything.',
  meaning: 'There was not enough genre or rating information in this file to place you. Take it as a compliment.',
  why: 'No genres could be found for these books.',
}

export function personalityFor(stats: Stats): Personality {
  const genre = genreTrait(stats)
  const habit = habitTrait(stats)
  if (genre) return { main: genre, habit: habit ?? undefined }
  return { main: habit ?? UNCATALOGUED }
}
