import type { Personality } from './personality'
import { ART, artFor, type CardArt } from './typeCards'
import type { ShelfBook, Stats } from './types'

/** The words for the three-card reading: the year, the reader, and the fortune. */

const num = (n: number) => n.toLocaleString('en-GB')
const plural = (n: number, word: string) => `${num(n)} ${word}${n === 1 ? '' : 's'}`

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']

/** 18 -> "Eighteen", 42 -> "Forty-Two"; numbers of 100 and over stay as figures. */
export function numberWord(n: number): string {
  if (n < 1 || n > 99) return num(n)
  if (n < 20) return ONES[n]
  return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '')
}

/** The name of the first card, in the manner of "the Eight of Cups". */
export const yearCardTitle = (stats: Stats) => `${numberWord(stats.bookCount)} of Books`

export function yearReading(stats: Stats): string {
  const parts = [`You turned ${num(stats.pages)} pages across ${plural(stats.bookCount, 'book')} and met ${plural(stats.authorCount, 'author')} along the way.`]
  if (stats.topGenre && stats.busiestMonth) parts.push(`${stats.topGenre.name} kept calling you back, and ${stats.busiestMonth.name} was when the spell was strongest.`)
  else if (stats.topGenre) parts.push(`${stats.topGenre.name} kept calling you back.`)
  if (stats.favourite) parts.push(`The one you loved best was ${stats.favourite.title}.`)
  return parts.join(' ')
}

export interface Fortune {
  title: string
  /** The tarot card that illustrates it. */
  card: CardArt
  text: string
}

/** Every fortune this reader's year can support; the reader draws through them in turn. */
export function fortunesFor(stats: Stats, personality: Personality, books: ShelfBook[], year: number): Fortune[] {
  const next = year + 1
  const out: Fortune[] = []
  const types = personality.main.genres
  const twist = books
    .filter((b) => b.genre && !types?.includes(b.genre))
    .sort((a, b) => stats.genreCounts[a.genre as string] - stats.genreCounts[b.genre as string])[0]

  if (twist?.genre) {
    out.push({
      title: 'The Open Door',
      card: ART['two-of-wands'],
      text: `You stepped into ${twist.genre} this year with ${twist.title}, and then stepped out again. The cards say the door is still ajar. Go back through it in ${next}.`,
    })
  }
  if (stats.longest?.pages) {
    out.push({
      title: 'The Mountain',
      card: ART['ten-of-wands'],
      text: `You climbed ${stats.longest.title}, all ${num(stats.longest.pages)} pages of it. Nothing on your shelf can frighten you now. A taller one is waiting, and you will enjoy the view.`,
    })
  }
  if (stats.droughtDays) {
    out.push({
      title: 'The Returning Tide',
      card: ART['six-of-swords'],
      text: `There were ${stats.droughtDays} days this year when no book was finished. Do not fret when it happens again. The tide went out, and the tide came back, as it always does.`,
    })
  }
  if (stats.busiestMonth) {
    out.push({
      title: 'The Golden Month',
      card: ART['ten-of-cups'],
      text: `${stats.busiestMonth.name} was your luckiest month, with ${plural(stats.busiestMonth.count, 'book')} finished. Keep your diary clear when it comes round again, and have a stack ready.`,
    })
  }
  if (stats.topAuthor && stats.topAuthor.count > 1) {
    out.push({
      title: 'The Faithful Companion',
      card: ART['six-of-cups'],
      text: `${stats.topAuthor.name} kept you company ${stats.topAuthor.count} times this year and has not let you down yet. There is at least one more of theirs in your future.`,
    })
  }
  out.push({
    title: 'The Unread Shelf',
    card: ART['four-of-pentacles'],
    text: `Your next favourite is a book you already own. It has been sitting on the shelf for some time, waiting very patiently. You will know it when you see it.`,
  })
  return out
}

const clip = (text: string, max = 40) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text)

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
