import type { ReactNode } from 'react'
import { SITE_NAME } from '../lib/brand'
import type { Personality } from '../lib/personality'
import type { Stats } from '../lib/types'

const num = (n: number) => n.toLocaleString('en-GB')
const stars = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(1)}/5`

/** Small deterministic generator so the same stats always print the same barcode. */
function bars(seed: number, count: number): number[] {
  let x = seed || 1
  return Array.from({ length: count }, () => {
    x = (x * 1103515245 + 12345) & 0x7fffffff
    return 1 + (x % 3)
  })
}

interface Props {
  stats: Stats
  periodLabel: string
  name: string
  personality: Personality
  /** Date printed on the receipt, e.g. "27 NOV 2026". */
  issued: string
  /** How many book lines to print before "+ X more items". */
  maxItems: number
}

const Line = ({ label, value, strong }: { label: ReactNode; value?: ReactNode; strong?: boolean }) => (
  <div className={`rc-line${strong ? ' rc-strong' : ''}`}>
    <span className="rc-clip">{label}</span>
    {value !== undefined && <span>{value}</span>}
  </div>
)

const Pick = ({ label, value, extra }: { label: string; value: string; extra?: string }) => (
  <div className="rc-pick">
    <div className="rc-label">{label}</div>
    <Line label={value} value={extra} />
  </div>
)

export function Receipt({ stats, periodLabel, name, personality, issued, maxItems }: Props) {
  const seed = stats.bookCount * 7919 + stats.pages * 31 + stats.authorCount
  const orderNo = String(seed % 1_000_000).padStart(6, '0')
  const shown = stats.items.slice(0, maxItems)
  const more = stats.items.length - shown.length
  const { main, habit } = personality

  const extras: [string, string][] = []
  if (stats.busiestMonth) extras.push(['Busiest month', `${stats.busiestMonth.name} (${stats.busiestMonth.count})`])
  if (stats.droughtDays) extras.push(['Longest drought', `${stats.droughtDays} days`])

  const notes: string[] = []
  if (stats.genreBasis < stats.bookCount) notes.push(`Genres from ${stats.genreBasis} of ${stats.bookCount} books`)
  if (stats.booksWithoutPages) notes.push(`${stats.booksWithoutPages} without a page count`)

  return (
    <div className="rc">
      <div className="rc-tear rc-tear-top" />
      <div className="rc-paper">
        <header className="rc-header">
          <div className="rc-brand">{SITE_NAME}</div>
          <div className="rc-co">Reading Co.</div>
          <div className="rc-for">Receipt for: {periodLabel}</div>
          <div>{issued} · Order #{orderNo}</div>
          {name.trim() && <div>Customer: {name.trim()}</div>}
        </header>

        <div className="rc-rule" />
        <div className="rc-line rc-head">
          <span>Item</span>
          <span>Pages</span>
        </div>
        {shown.map((item, i) => (
          <Line key={i} label={item.title} value={item.pages ? num(item.pages) : '—'} />
        ))}
        {more > 0 && <div className="rc-more">+ {more} more {more === 1 ? 'item' : 'items'}</div>}

        <div className="rc-rule" />
        <Line strong label="Books" value={num(stats.bookCount)} />
        <Line strong label="Total pages" value={num(stats.pages)} />
        <Line label="Authors" value={num(stats.authorCount)} />
        <Line label="Genres" value={stats.genreBasis ? num(stats.genreCount) : '—'} />
        {stats.ratedCount > 0 && <Line label="Average rating" value={`${stats.avgRating.toFixed(1)}/5`} />}

        <div className="rc-rule" />
        {stats.favourite && <Pick label="Favourite" value={stats.favourite.title} extra={stars(stats.favourite.rating)} />}
        {stats.longest && <Pick label="Longest book" value={stats.longest.title} extra={`${num(stats.longest.pages ?? 0)}pp`} />}
        {stats.topGenre && <Pick label="Top genre" value={stats.topGenre.name} extra={`×${stats.topGenre.count}`} />}
        {stats.topAuthor && <Pick label="Top author" value={stats.topAuthor.name} extra={`×${stats.topAuthor.count}`} />}
        {stats.finishedAnyway && <Pick label="Finished anyway" value={stats.finishedAnyway.title} extra={stars(stats.finishedAnyway.rating)} />}

        {extras.length > 0 && (
          <>
            <div className="rc-rule" />
            {extras.map(([label, value]) => (
              <Line key={label} label={label} value={value} />
            ))}
          </>
        )}

        <div className="rc-rule" />
        <div className="rc-persona">
          <div className="rc-stamp">
            <div className="rc-stamp-label">Reader personality</div>
            <div className="rc-stamp-name">{main.name}</div>
            {habit && <div className="rc-stamp-label">&amp; {habit.name}</div>}
          </div>
          <p className="rc-blurb">{main.line}</p>
        </div>

        <div className="rc-barcode">
          {bars(seed, 64).map((w, i) => (
            <span key={i} style={{ width: w, opacity: i % 2 ? 0 : 1 }} />
          ))}
        </div>
        <div className="rc-foot">Thank you for reading</div>
        <div className="rc-foot">No refunds on plot twists</div>
        {notes.length > 0 && <div className="rc-note">{notes.join(' · ')}</div>}
      </div>
      <div className="rc-tear rc-tear-bottom" />
    </div>
  )
}
