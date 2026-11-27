import type { Stats } from './types'

export interface Trait {
  name: string
  /** One short line, printed on the personality card. */
  line: string
  /** What the type means, shown under the card once it is revealed. */
  meaning: string
  /** The evidence from this reader's own numbers. */
  why: string
  /** Genres that make up this type; absent for habit types and The Omnivore. */
  genres?: string[]
}

export interface Personality {
  /** The headline type. */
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
    line: "Real life is fine. It just doesn't come with a map at the front.",
    meaning:
      "You'd rather be somewhere else, ideally somewhere with dragons, a questionable magic system and at least two moons. Nine hundred pages doesn't bother you, as long as they take you a long way from the washing-up.",
    genres: ['Fantasy'],
  },
  {
    name: 'The Futurist',
    line: 'Reads the future so the present feels less odd.',
    meaning:
      "Spaceships, strange technology, societies that took a different turn. You like a book that asks 'what if?' and then actually follows it through, and you've almost certainly explained a plot to someone who didn't ask.",
    genres: ['Science Fiction'],
  },
  {
    name: 'The Hopeless Romantic',
    line: 'Will sit through 300 pages of pining for one decent kiss.',
    meaning:
      "You're here for the slow burn, the misunderstanding in the rain and the bit where they finally say it. You know roughly how it ends before you start, and that's exactly the point.",
    genres: ['Romance'],
  },
  {
    name: 'The Armchair Detective',
    line: 'Suspected the nice one from chapter two. Was right.',
    meaning:
      "You read with one eyebrow raised. Nobody's alibi is safe, least of all the helpful neighbour's, and you're quietly thrilled on the rare occasion a book manages to fool you.",
    genres: ['Mystery & Crime', 'Thriller', 'True Crime'],
  },
  {
    name: 'The Night Owl',
    line: 'Reads the creepy ones at night, then checks the landing.',
    meaning:
      'You like a book that makes the house sound different. Slow dread, a bad feeling about the cellar, something not quite right about the neighbours. Sleep is for people who read other genres.',
    genres: ['Horror'],
  },
  {
    name: 'The Time Traveller',
    line: "Happiest in any century that isn't this one.",
    meaning:
      "Give you a royal court, a wartime kitchen or a ship that hasn't sunk yet and you're gone. You like knowing how people really lived, and you've lost whole evenings checking whether a detail was true.",
    genres: ['Historical Fiction', 'History'],
  },
  {
    name: 'The Old Soul',
    line: 'Owns a pencil purely for underlining.',
    meaning:
      "You go for the books people mean when they say 'proper books', and you read them properly. A good sentence gets read twice. You don't mind if not much happens, so long as it's well put.",
    genres: ['Classics', 'Literary Fiction', 'Poetry', 'Short Stories', 'General Fiction'],
  },
  {
    name: 'The People Watcher',
    line: 'Nosy, but in a literary way.',
    meaning:
      "Other people's lives are the best stories going, and you'd take a good memoir over most novels. You want to know what they were thinking, where it went wrong and who they fell out with.",
    genres: ['Biography & Memoir'],
  },
  {
    name: 'The Curious Mind',
    line: 'Started with one question. Now has eleven.',
    meaning:
      "You read to find things out, and it rarely stops at one book. Black holes this month, the history of salt the next. You're the one at dinner saying 'I was reading about this, actually'.",
    genres: ['Science & Nature', 'Philosophy', 'Politics & Society', 'Travel', 'Food & Cooking', 'General Nonfiction'],
  },
  {
    name: 'The Self-Improver',
    line: "Has a new morning routine. It's the fourth this year.",
    meaning:
      "You like a book that gives you something to try on Monday. Habits, money, focus, work: if there's a better way of doing it, you want to hear the argument. Some of it even sticks.",
    genres: ['Self-Help & Psychology', 'Business'],
  },
  {
    name: 'The Young at Heart',
    line: 'Never accepted that the good books stop at sixteen.',
    meaning:
      "Young adult, graphic novels, the funny ones, the books you loved as a kid. You read because it's fun, and you've no time for anyone who thinks that makes it less serious.",
    genres: ['Young Adult', "Children's", 'Graphic Novels', 'Humour'],
  },
  {
    name: 'The Seeker',
    line: 'Reads slowly. Thinks about it for a week.',
    meaning:
      "You're drawn to the big questions: faith, purpose, how to live a decent life. These aren't books you race through, and you tend to come back to the same ones.",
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
      name: 'The Omnivore',
      line: 'A thriller, a cookbook and some poetry walk into a tote bag.',
      meaning:
        "You don't have a genre, you have a pile. Whatever looked good at the time goes on it, and your next book almost never resembles your last. Recommending you something is impossible, in a good way.",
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
      name: 'The Speed Demon',
      line: 'Finished one on the bus. Started another at the stop.',
      meaning:
        "Fifty books or more in a year works out at roughly one a week. Either you read very fast or you've quietly given up television.",
      why: `You finished ${stats.bookCount} books this year.`,
    }
  }
  if (stats.bookCount >= 4 && months.length > 1 && months[0] >= 3 && months[0] >= 2 * months[1]) {
    return {
      name: 'The Binger',
      line: 'Nothing for weeks, then five books in a fortnight.',
      meaning:
        "You don't read steadily, you read in bursts. One month leaves the rest standing, usually because a series got its hooks in or you finally had a week off.",
      why: `${stats.busiestMonth?.name ?? 'Your busiest month'} alone had ${months[0]} books, at least twice as many as any other month.`,
    }
  }
  if (stats.chunkyCount >= 3 && stats.chunkyCount / stats.bookCount >= 0.3) {
    return {
      name: 'The Chunky Book Champion',
      line: "If it can't prop a door open, why bother?",
      meaning:
        "You pick the long ones on purpose. Five hundred pages doesn't put you off; if anything it's a selling point. Your wrists have opinions about this.",
      why: `${stats.chunkyCount} of your ${stats.bookCount} books ran past 500 pages.`,
    }
  }
  if (stats.ratedCount >= 3 && stats.avgRating >= 4.2) {
    return {
      name: 'The Generous Critic',
      line: 'Five stars. Five stars. Oh go on then, five stars.',
      meaning:
        "You like most of what you read, and you say so. Either you're very good at choosing books or you're just kind, and neither is a bad thing.",
      why: `Your average rating was ${rating} out of 5.`,
    }
  }
  if (stats.ratedCount >= 3 && stats.avgRating < 3.2) {
    return {
      name: 'The Tough Crowd',
      line: 'Three stars from you is practically a standing ovation.',
      meaning:
        "A book has to work for its stars with you. You don't hand out fives for effort, so when you do rate something highly, people should take note.",
      why: `Your average rating was ${rating} out of 5.`,
    }
  }
  const active = months.filter((n) => n > 0).length
  if (months.length >= 6 && active / months.length >= 0.8 && months[0] <= 2 * (stats.bookCount / months.length)) {
    return {
      name: 'The Steady Turner',
      line: 'A chapter a night, every night. No fuss.',
      meaning:
        "No slumps, no binges, just a book on the go all year round. It's the least dramatic way to read, and it gets through more than you'd think.",
      why: `You finished at least one book in ${active} of ${plural(months.length, 'month')}.`,
    }
  }
  return null
}

const UNCATALOGUED: Trait = {
  name: 'The Uncatalogued',
  line: "We looked. We couldn't pin you down.",
  meaning: "There wasn't enough genre or rating information in this file for us to work out your type. It's us, not you.",
  why: "We couldn't find genres for these books.",
}

export function personalityFor(stats: Stats): Personality {
  const genre = genreTrait(stats)
  const habit = habitTrait(stats)
  if (genre) return { main: genre, habit: habit ?? undefined }
  return { main: habit ?? UNCATALOGUED }
}
