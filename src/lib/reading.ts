import type { Personality } from './personality'
import { ART, artFor, yearArtFor, type CardArt } from './typeCards'
import type { ShelfBook, Stats } from './types'

/** The words for the three-card reading. Every card goes by its own tarot name. */

const num = (n: number) => n.toLocaleString('en-GB')
const plural = (n: number, word: string) => `${num(n)} ${word}${n === 1 ? '' : 's'}`
const clip = (text: string, max = 40) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text)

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

/** A few plain sentences on how the year went, for the page and for the image people share. */
export function yearSummary(stats: Stats, personality: Personality): string {
  const parts = [`${plural(stats.bookCount, 'book')} and ${num(stats.pages)} pages, by ${plural(stats.authorCount, 'author')}.`]
  if (stats.topGenre && stats.busiestMonth) parts.push(`${stats.topGenre.name} kept calling, and ${stats.busiestMonth.name} was the busiest month.`)
  else if (stats.topGenre) parts.push(`${stats.topGenre.name} kept calling.`)
  else if (stats.busiestMonth) parts.push(`${stats.busiestMonth.name} was the busiest month.`)
  if (stats.favourite) {
    const title = clip(stats.favourite.title)
    // A shortened title already ends in an ellipsis, so it takes no full stop.
    parts.push(`The favourite was ${title}${title.endsWith('…') ? '' : '.'}`)
  }
  if (personality.habit) parts.push(`Crossed by ${artFor(personality.habit.name).name}.`)
  return parts.join(' ')
}
