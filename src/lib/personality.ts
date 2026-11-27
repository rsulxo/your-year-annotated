import type { Stats } from './types'

/**
 * Works out which tarot card stands for a reader, from the genres they read and how they read.
 *
 * Each entry's `name` is an internal key only and is never shown. What the reader sees is the
 * tarot card it maps to in typeCards.ts (for example 'The Escapist' is drawn as The Fool),
 * together with the `line` and `meaning` written here in terms of that card.
 */

export interface Trait {
  /** Internal key. The reader sees the tarot card's own name instead. */
  name: string
  /** One short line about the card. */
  line: string
  /** What the card says about this reader. */
  meaning: string
  /** The evidence from this reader's own numbers. */
  why: string
  /** Genres that lead to this card; absent for habit cards and the Seven of Cups. */
  genres?: string[]
}

export interface Personality {
  /** The reader's card. */
  main: Trait
  /** A second card from reading habits, which "crosses" the first. */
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
    // The Fool
    name: 'The Escapist',
    line: 'A bag over one shoulder and no idea where the path goes. Perfect.',
    meaning:
      "The Fool steps off the edge of the map without a second thought, and so do you. You read to be somewhere else entirely, ideally somewhere with dragons, and you never check how long the journey is before setting out.",
    genres: ['Fantasy'],
  },
  {
    // Three of Wands
    name: 'The Futurist',
    line: "Stands on the cliff and watches for ships that haven't been built yet.",
    meaning:
      "The Three of Wands looks out to sea and waits for what's coming. That's you with a book: always facing the horizon, happiest with strange futures, other planets and the question 'what if?'",
    genres: ['Science Fiction'],
  },
  {
    // Two of Cups
    name: 'The Hopeless Romantic',
    line: 'Two cups raised, and a promise that it all works out in the end.',
    meaning:
      "The Two of Cups is the card of two people finding each other, which is exactly what you read for. You'll sit through any amount of pining and misunderstanding, as long as they get there by the last page.",
    genres: ['Romance'],
  },
  {
    // Justice
    name: 'The Armchair Detective',
    line: 'Weighs every alibi, and usually finds it wanting.',
    meaning:
      "Justice holds the scales and misses nothing. Neither do you. You read with one eyebrow raised, you never trust the helpful neighbour, and you're quietly delighted on the rare occasion a book manages to fool you.",
    genres: ['Mystery & Crime', 'Thriller', 'True Crime'],
  },
  {
    // The Moon
    name: 'The Night Owl',
    line: 'Strange things come out at night. You stay up to meet them.',
    meaning:
      'The Moon rules the hours when nothing is quite what it seems. You like a book that makes the house sound different: slow dread, a bad feeling about the cellar, and the lamp left on afterwards.',
    genres: ['Horror'],
  },
  {
    // Wheel of Fortune
    name: 'The Time Traveller',
    line: 'The wheel turns, and you like to see where it has been.',
    meaning:
      "The Wheel of Fortune turns through every age, lifting some up and dropping others. You read to watch it happen: royal courts, wartime kitchens, ships that haven't sunk yet. You've lost whole evenings checking whether a detail was true.",
    genres: ['Historical Fiction', 'History'],
  },
  {
    // The Hermit
    name: 'The Old Soul',
    line: 'A lamp, a quiet corner, and a sentence worth reading twice.',
    meaning:
      "The Hermit carries his lamp up the mountain alone and is perfectly happy about it. You read the same way: slowly, properly, with a pencil for underlining. You don't mind if not much happens, so long as it's well put.",
    genres: ['Classics', 'Literary Fiction', 'Poetry', 'Short Stories', 'General Fiction'],
  },
  {
    // The High Priestess
    name: 'The People Watcher',
    line: 'Sits very still and notices everything.',
    meaning:
      "The High Priestess keeps other people's secrets, and you'd rather like to hear them. Real lives are the best stories going: what they were thinking, where it went wrong and who they fell out with.",
    genres: ['Biography & Memoir'],
  },
  {
    // The Magician
    name: 'The Curious Mind',
    line: 'Every tool on the table, and a need to know how each one works.',
    meaning:
      'The Magician has everything laid out in front of him and wants to understand all of it. You read to find things out, and it rarely stops at one book. Black holes this month, the history of salt the next.',
    genres: ['Science & Nature', 'Philosophy', 'Politics & Society', 'Travel', 'Food & Cooking', 'General Nonfiction'],
  },
  {
    // Temperance
    name: 'The Self-Improver',
    line: 'A little of this, a little of that, until the balance is right.',
    meaning:
      'Temperance pours carefully from one cup to the other, always adjusting. You read like that: looking for a slightly better way of doing things, something to try on Monday. Some of it even sticks.',
    genres: ['Self-Help & Psychology', 'Business'],
  },
  {
    // Page of Wands
    name: 'The Young at Heart',
    line: 'A feather in the cap and the whole road still ahead.',
    meaning:
      "The Page of Wands is the youngest of the court and the keenest to set off. You read for the fun of it: the adventures, the funny ones, the books you loved as a kid. You've no time for anyone who calls that less serious.",
    genres: ['Young Adult', "Children's", 'Graphic Novels', 'Humour'],
  },
  {
    // The Hierophant
    name: 'The Seeker',
    line: 'Keeps the old questions, and takes his time over them.',
    meaning:
      "The Hierophant is the keeper of teaching and tradition. You're drawn to the big questions: faith, purpose, how to live a decent life. These aren't books you race through, and you tend to come back to the same ones.",
    genres: ['Religion & Spirituality'],
  },
]

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

/** "Fantasy", "Mystery & Crime and Thriller", "A, B and C" */
const listed = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`)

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
      // Seven of Cups
      name: 'The Omnivore',
      line: "Seven cups, each holding something different. You'll have them all.",
      meaning:
        "The Seven of Cups shows someone faced with more choices than anyone could want, and quite unable to pick. That's your bookshelf. You don't have a genre, you have a pile, and your next book almost never resembles your last.",
      why: `Your books were spread over ${stats.genreCount} genres, and no single one made up more than a third.`,
    }
  }

  const shelves = listed(best.genres.filter((g) => stats.genreCounts[g]))
  const basis = stats.genreBasis
  let why: string
  if (basis === 1) why = `The one book we found a genre for was ${shelves}.`
  else if (bestScore === basis) why = `All ${basis} books we found a genre for were ${shelves}.`
  else why = `${bestScore} of the ${basis} books we found a genre for ${bestScore === 1 ? 'was' : 'were'} ${shelves}.`

  return { name: best.name, line: best.line, meaning: best.meaning, why, genres: best.genres }
}

function habitTrait(stats: Stats): Trait | null {
  const months = [...stats.monthCounts].sort((a, b) => b - a)
  const rating = stats.avgRating.toFixed(1)

  if (stats.bookCount >= 50) {
    return {
      // The Chariot
      name: 'The Speed Demon',
      line: 'Reins in hand and no intention of slowing down.',
      meaning:
        "The Chariot only goes forwards, and quickly. Fifty books or more in a year is about one a week. Either you read very fast or you've quietly given up television.",
      why: `You finished ${stats.bookCount} books this year.`,
    }
  }
  if (stats.bookCount >= 4 && months.length > 1 && months[0] >= 3 && months[0] >= 2 * months[1]) {
    return {
      // The Tower
      name: 'The Binger',
      line: 'Calm for weeks, and then everything at once.',
      meaning:
        "The Tower is the card of sudden upheaval, and your reading year had one. You don't read steadily, you read in bursts: one month leaves the rest standing, usually because a series got its hooks in.",
      why: `${stats.busiestMonth?.name ?? 'Your busiest month'} alone had ${months[0]} books, at least twice as many as any other month.`,
    }
  }
  if (stats.chunkyCount >= 3 && stats.chunkyCount / stats.bookCount >= 0.3) {
    return {
      // Strength
      name: 'The Chunky Book Champion',
      line: "Gently holding a lion's jaws. Or a 900-page hardback.",
      meaning:
        'Strength is the card of patience and stamina, and you have both. You pick the long ones on purpose; five hundred pages is a selling point. Your wrists have opinions about this.',
      why: `${stats.chunkyCount} of your ${stats.bookCount} books ran past 500 pages.`,
    }
  }
  if (stats.ratedCount >= 3 && stats.avgRating >= 4.2) {
    return {
      // The Empress
      name: 'The Generous Critic',
      line: 'Generous to a fault, and quite happy about it.',
      meaning:
        "The Empress gives freely, and so do you, mostly in stars. You like most of what you read and you say so. Either you choose very well or you're simply kind, and neither is a bad thing.",
      why: `Your average rating was ${rating} out of 5.`,
    }
  }
  if (stats.ratedCount >= 3 && stats.avgRating < 3.2) {
    return {
      // The Emperor
      name: 'The Tough Crowd',
      line: 'Sits on a stone throne and is not easily impressed.',
      meaning:
        'The Emperor has standards and keeps to them. A book has to work for its stars with you, so when you do rate something highly, people should take note.',
      why: `Your average rating was ${rating} out of 5.`,
    }
  }
  const active = months.filter((n) => n > 0).length
  if (months.length >= 6 && active / months.length >= 0.8 && months[0] <= 2 * (stats.bookCount / months.length)) {
    return {
      // Eight of Pentacles
      name: 'The Steady Turner',
      line: 'One coin at a time, and then another, and then another.',
      meaning:
        "The Eight of Pentacles shows a craftsman at his bench, doing a little every day. No slumps, no binges, just a book on the go all year round. It gets through more than you'd think.",
      why: `You finished at least one book in ${active} of ${plural(months.length, 'month')}.`,
    }
  }
  return null
}

const UNCATALOGUED: Trait = {
  // The Hanged Man
  name: 'The Uncatalogued',
  line: 'Seeing things from an angle nobody else has tried.',
  meaning:
    "The Hanged Man hangs upside down and sees the world differently for it. We couldn't find enough about your books to place you more exactly, so the cards have left you somewhere in between.",
  why: "We couldn't find genres for these books.",
}

export function personalityFor(stats: Stats): Personality {
  const genre = genreTrait(stats)
  const habit = habitTrait(stats)
  if (genre) return { main: genre, habit: habit ?? undefined }
  return { main: habit ?? UNCATALOGUED }
}
