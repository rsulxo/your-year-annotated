import type { Personality } from './personality'
import { ART, artFor, yearArtFor, type CardArt } from './typeCards'
import type { ShelfBook, Stats } from './types'

/** The words for the three-card reading. Every card goes by its own tarot name. */

const num = (n: number) => n.toLocaleString('en-GB')
const plural = (n: number, word: string) => `${num(n)} ${word}${n === 1 ? '' : 's'}`
const clip = (text: string, max = 34) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text)

/** What the first card says about the size of the year, before the numbers. */
const YEAR_OPENINGS: Record<string, string> = {
  'ace-of-cups': 'The Ace of Cups is a cup only just beginning to fill. A small year, but every reading life starts with one like it.',
  'nine-of-cups': 'The Nine of Cups is the wish card: a year that went the way you hoped, and the satisfied look of someone who knows it.',
  'nine-of-pentacles': 'The Nine of Pentacles stands in a garden she planted herself, with plenty to show for it. This was a full year, and you made it so.',
  'eight-of-wands': 'The Eight of Wands is eight staves flying through the air at once. Your year moved fast, and hardly touched the ground.',
}

export function yearReading(stats: Stats): string {
  const parts = [
    YEAR_OPENINGS[yearArtFor(stats.bookCount).slug],
    `You turned ${num(stats.pages)} pages across ${plural(stats.bookCount, 'book')} and met ${plural(stats.authorCount, 'author')} along the way.`,
  ]
  if (stats.topGenre && stats.busiestMonth) parts.push(`${stats.topGenre.name} kept calling you back, and ${stats.busiestMonth.name} was when the spell was strongest.`)
  else if (stats.topGenre) parts.push(`${stats.topGenre.name} kept calling you back.`)
  if (stats.favourite) parts.push(`The one you loved best was ${stats.favourite.title}.`)
  return parts.join(' ')
}

export interface Fortune {
  /** The tarot card's own name. */
  title: string
  card: CardArt
  text: string
}

const fortune = (slug: string, text: string): Fortune => ({ title: ART[slug].name, card: ART[slug], text })

/** Every fortune this reader's year can support; the reader draws through them in turn. */
export function fortunesFor(stats: Stats, personality: Personality, books: ShelfBook[], year: number): Fortune[] {
  const next = year + 1
  const out: Fortune[] = []
  const types = personality.main.genres
  const twist = books
    .filter((b) => b.genre && !types?.includes(b.genre))
    .sort((a, b) => stats.genreCounts[a.genre as string] - stats.genreCounts[b.genre as string])[0]

  if (twist?.genre) {
    out.push(
      fortune(
        'two-of-wands',
        `The Two of Wands stands on the battlements with the world in one hand, deciding where to go next. You stepped into ${twist.genre} this year with ${twist.title}, and then stepped out again. The cards say go back in ${next}.`,
      ),
    )
  }
  if (stats.longest?.pages) {
    out.push(
      fortune(
        'ten-of-wands',
        `The Ten of Wands carries a heavy load a long way, and gets there. You carried ${stats.longest.title}, all ${num(stats.longest.pages)} pages of it. Nothing on your shelf can frighten you now, and a longer one is waiting.`,
      ),
    )
  }
  if (stats.droughtDays) {
    out.push(
      fortune(
        'six-of-swords',
        `The Six of Swords is a quiet crossing to calmer water. There were ${stats.droughtDays} days this year when no book was finished. Don't fret when it happens again; you always reach the other side.`,
      ),
    )
  }
  if (stats.busiestMonth) {
    out.push(
      fortune(
        'ten-of-cups',
        `The Ten of Cups is the happiest card in the deck, all rainbow and contentment. ${stats.busiestMonth.name} was yours, with ${plural(stats.busiestMonth.count, 'book')} finished. Keep your diary clear when it comes round again.`,
      ),
    )
  }
  if (stats.topAuthor && stats.topAuthor.count > 1) {
    out.push(
      fortune(
        'six-of-cups',
        `The Six of Cups is the card of old friends and fond returns. ${stats.topAuthor.name} kept you company ${stats.topAuthor.count} times this year and hasn't let you down yet. There's at least one more of theirs in your future.`,
      ),
    )
  }
  out.push(
    fortune(
      'four-of-pentacles',
      'The Four of Pentacles holds on tightly to what it has. So do you, judging by your shelves. Your next favourite is a book you already own, and it has been waiting very patiently.',
    ),
  )
  return out
}

/** A headline for the year, set by the reader's own card. */
const HEADLINES: Record<string, string> = {
  fool: 'A year spent well off the map',
  'three-of-wands': 'A year spent watching the horizon',
  'two-of-cups': 'A year of happy endings',
  justice: 'A year of weighing the evidence',
  moon: 'A year of reading after dark',
  'wheel-of-fortune': 'A year spent in other centuries',
  hermit: 'A quiet year of good sentences',
  'high-priestess': "A year of other people's secrets",
  magician: 'A year of finding things out',
  temperance: 'A year of small improvements',
  'page-of-wands': 'A year read purely for fun',
  hierophant: 'A year with the big questions',
  'seven-of-cups': 'A year of a bit of everything',
  'hanged-man': "A year that won't be pinned down",
  chariot: 'A year at full gallop',
  tower: 'A year that arrived all at once',
  strength: 'A year of very long books',
  empress: 'A year of five-star reads',
  emperor: 'A year of high standards',
  'eight-of-pentacles': 'A year of steady reading',
}

/** How the first card describes the size of the year. */
const YEAR_WORDS: Record<string, string> = {
  'ace-of-cups': 'a small year, and a start',
  'nine-of-cups': 'a contented year',
  'nine-of-pentacles': 'a full year',
  'eight-of-wands': 'a fast year',
}

/** What a crossing habit card adds, as the tail of a sentence. */
const HABIT_TAILS: Record<string, string> = {
  chariot: 'at a pace of about a book a week',
  tower: 'when most of it arrived in one great burst',
  strength: 'and the longer the book, the better',
  empress: 'with stars handed out freely',
  emperor: 'with every star hard won',
  'eight-of-pentacles': 'though no month went by without a book',
}

/** What each fortune card promises, in a few words. */
const AHEAD: Record<string, string> = {
  'two-of-wands': 'a door left ajar, and a reason to go back through it',
  'ten-of-wands': 'an even longer book, carried all the way',
  'six-of-swords': 'calmer water, and an easy crossing',
  'ten-of-cups': 'another golden month',
  'six-of-cups': 'the return of an old favourite',
  'four-of-pentacles': 'a book that is already on the shelf',
}

export interface SpreadReading {
  headline: string
  body: string
  /** What the fortune card points to. */
  ahead: string
}

/**
 * The reading as one short piece of writing: what the three cards say about this reader, taken together.
 * Used under the table and on the image people share.
 */
export function spreadReading(stats: Stats, personality: Personality, fortune: Fortune): SpreadReading {
  const card = artFor(personality.main.name).slug
  const cross = personality.habit ? artFor(personality.habit.name).slug : card
  const sentences = [
    `The cards show ${YEAR_WORDS[yearArtFor(stats.bookCount).slug]}: ${plural(stats.bookCount, 'book')} and ${num(stats.pages)} pages, by ${plural(stats.authorCount, 'author')}.`,
  ]

  const favourite = stats.favourite ? clip(stats.favourite.title) : ''
  // "Most" only when the top genre really was most of the year.
  const genre = stats.topGenre
    ? stats.topGenre.count / stats.genreBasis >= 0.4
      ? `Most of it was spent in ${stats.topGenre.name}`
      : `${stats.topGenre.name} came up more than anything else`
    : ''
  if (genre && favourite) sentences.push(`${genre}, and ${favourite} was the one loved best.`)
  else if (genre) sentences.push(`${genre}.`)
  else if (favourite) sentences.push(`${favourite} was the one loved best.`)

  const tail = HABIT_TAILS[cross]
  if (stats.busiestMonth && tail) sentences.push(`${stats.busiestMonth.name} was the busiest month, ${tail}.`)
  else if (stats.busiestMonth) sentences.push(`${stats.busiestMonth.name} was the busiest month.`)
  else if (tail) sentences.push(`It was a year read ${tail}.`)

  return {
    headline: HEADLINES[card] ?? 'A year in books',
    body: sentences.join(' '),
    ahead: AHEAD[fortune.card.slug] ?? fortune.title,
  }
}
