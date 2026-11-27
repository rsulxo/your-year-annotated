import type { CSSProperties, Ref } from 'react'
import { HASHTAG, SITE_NAME } from '../lib/brand'
import type { Personality } from '../lib/personality'
import { styleOf } from '../lib/typeStyle'
import type { Stats } from '../lib/types'

const num = (n: number) => n.toLocaleString('en-GB')
const plural = (n: number, word: string) => `${num(n)} ${word}${n === 1 ? '' : 's'}`
const clip = (text: string, max = 38) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text)
const edition = (n: number) => `No. ${String(n).padStart(2, '0')}`

/** The back-cover blurb, written from the reader's own numbers. */
function blurbFor(stats: Stats, personality: Personality): string {
  const parts = [`${plural(stats.bookCount, 'book')} and ${num(stats.pages)} pages, by ${plural(stats.authorCount, 'author')}.`]
  if (stats.topGenre) {
    const others = stats.genreCount - 1
    parts.push(others > 0 ? `Mostly ${stats.topGenre.name}, with detours into ${plural(others, 'other genre')}.` : `${stats.topGenre.name} from start to finish.`)
  }
  const fav = stats.favourite && clip(stats.favourite.title)
  const long = stats.longest && clip(stats.longest.title)
  if (fav && long && fav === long) parts.push(`${fav} was both the favourite and the longest.`)
  else if (fav && long) parts.push(`The favourite was ${fav}; the longest, ${long}.`)
  else if (fav) parts.push(`The favourite was ${fav}.`)
  else if (long) parts.push(`The longest was ${long}.`)
  if (personality.habit) parts.push(`Also answers to ${personality.habit.name}.`)
  return parts.join(' ')
}

/** Largest title size (px) at which the longest word still fits the cover's 300px column. */
function titleSize(name: string): number {
  const longestWord = Math.max(...name.split(' ').map((w) => w.length))
  const size = Math.min(58, Math.floor(300 / (0.6 * longestWord)))
  return name.length > 16 ? Math.min(size, 46) : size
}

interface Props {
  ref?: Ref<HTMLDivElement>
  stats: Stats
  personality: Personality
  year: number
  /** Printed as the author; "A Reader" when left blank. */
  name: string
  colour: string
}

/**
 * The shareable: a book cover about the reader, 360x640 and exported at 1080x1920.
 * Their type is the title, their name the author, and their year the blurb.
 */
export function Cover({ ref, stats, personality, year, name, colour }: Props) {
  const { main } = personality
  const type = styleOf(main.name)
  const author = name.trim() || 'A Reader'

  return (
    <div className="cv" ref={ref} style={{ backgroundColor: colour }}>
      <div className="cv-frame" />
      <div className="cv-top">
        <span>{SITE_NAME}</span>
        <span>{edition(type.number)}</span>
      </div>
      <div className="cv-main">
        <p className="cv-sub">A year in {plural(stats.bookCount, 'book')}</p>
        <div className="cv-title" style={{ fontSize: titleSize(main.name) } as CSSProperties}>{main.name}</div>
        <div className="cv-rule" />
        <p className="cv-line">{main.line}</p>
        <p className="cv-by">
          <i>by</i> <span className={author.length > 16 ? 'cv-by-long' : undefined}>{author}</span>
        </p>
      </div>
      <p className="cv-blurb">{blurbFor(stats, personality)}</p>
      <div className="cv-foot">
        <span>{year} edition</span>
        <span>{HASHTAG}</span>
      </div>
    </div>
  )
}
