import type { Ref } from 'react'
import { HASHTAG } from '../lib/brand'
import { genreColourOf } from '../lib/colours'
import type { Personality } from '../lib/personality'
import { styleOf, TYPE_COUNT } from '../lib/typeStyle'
import type { ShelfBook, Stats } from '../lib/types'

const num = (n: number) => n.toLocaleString('en-GB')
/** Long names such as "The Chunky Book Champion" are set a size smaller. */
const sizeOf = (name: string) => (name.length > 16 ? ' st-name-long' : '')
/** Habit badges drop the article so the longest one still fits on one line. */
const short = (name: string) => name.replace(/^The /, '')
const tight = (text: string) => (text.length > 7 ? 'st-tight' : undefined)

/** The revealed side of the personality card. */
export function TypeFace({ personality }: { personality: Personality }) {
  const { main, habit } = personality
  const type = styleOf(main.name)
  return (
    <>
      <i className="st-emblem">{type.emblem}</i>
      <i className="st-mono">Reader type {type.number} of {TYPE_COUNT}</i>
      <b className={`st-type-name${sizeOf(main.name)}`}>{main.name}</b>
      {habit && <i className="st-badge">{styleOf(habit.name).emblem} {short(habit.name)}</i>}
      <em>{main.line}</em>
    </>
  )
}

interface ShareCardProps {
  ref?: Ref<HTMLDivElement>
  books: ShelfBook[]
  stats: Stats
  personality: Personality
  /** "2026" or "all time". */
  label: string
  colour: string
}

/** The 360x640 card that is exported at 1080x1920. */
export function ShareCard({ ref, books, stats, personality, label, colour }: ShareCardProps) {
  const { main, habit } = personality
  const type = styleOf(main.name)
  const colourOf = genreColourOf(stats)

  // Mini shelf: scaled so any number of books fits one row.
  const maxPages = stats.longest?.pages ?? 1
  const widths = books.map((b) => 5 + ((b.pages ?? (stats.avgPages || 250)) / maxPages) * 16)
  const scale = Math.min(1, 290 / widths.reduce((sum, w) => sum + w + 2, 0))
  const pages = num(stats.pages)
  const count = num(stats.bookCount)

  return (
    <div className="st-poster" ref={ref} style={{ backgroundColor: colour }}>
      <div className="st-poster-frame" aria-hidden="true" />
      <div className="st-poster-emblem">{type.emblem}</div>
      <p className="st-mono">My {label} in books · type {type.number}/{TYPE_COUNT}</p>
      <div className={`st-poster-name${sizeOf(main.name)}`}>{main.name}</div>
      {habit && <div className="st-badge">{styleOf(habit.name).emblem} {short(habit.name)}</div>}
      <div className="st-tiles">
        <div style={{ background: '#F9C6D3' }}><b className={tight(count)}>{count}</b><span>books</span></div>
        <div style={{ background: '#FFF1B8' }}><b className={tight(pages)}>{pages}</b><span>pages</span></div>
        <div style={{ background: '#C8EBD9' }}><b>{num(stats.authorCount)}</b><span>authors</span></div>
        <div style={{ background: '#D9C8F5' }}><b>{stats.genreBasis ? stats.genreCount : '—'}</b><span>genres</span></div>
      </div>
      <div className={`st-row st-row-mini${scale < 0.6 ? ' st-row-dense' : ''}`}>
        {books.map((b, i) => (
          <i key={b.id} style={{ width: Math.max(1.5, widths[i] * scale), height: 44 + ((i * 7) % 5) * 6, background: colourOf(b.genre) }} />
        ))}
      </div>
      <dl>
        {stats.topGenre && <div><dt>Top genre</dt><dd>{stats.topGenre.name}</dd></div>}
        {stats.topAuthor && <div><dt>Top author</dt><dd>{stats.topAuthor.name}</dd></div>}
        {stats.favourite && <div><dt>Favourite</dt><dd>{stats.favourite.title}</dd></div>}
        {stats.longest && <div><dt>Longest</dt><dd>{stats.longest.title}</dd></div>}
      </dl>
      <div className="st-poster-tag">{HASHTAG}</div>
    </div>
  )
}
