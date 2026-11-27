import { forwardRef, type CSSProperties } from 'react'
import type { Palette } from '../lib/palettes'
import type { Personality } from '../lib/personality'
import type { Stats } from '../lib/types'

const num = (n: number) => n.toLocaleString('en-GB')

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
  palette: Palette
  /** Date printed on the card, e.g. "27 NOV 2026". */
  issued: string
}

const Row = ({ label, value }: { label: string; value: string }) => (
  <div className="rc-row">
    <span>{label}</span>
    <span className="rc-dots" />
    <span>{value}</span>
  </div>
)

const Detail = ({ label, value, extra }: { label: string; value: string; extra?: string }) => (
  <div className="rc-detail">
    <div className="rc-label">{label}</div>
    <div className="rc-row">
      <span className="rc-clip">{value}</span>
      {extra && <span className="rc-extra">{extra}</span>}
    </div>
  </div>
)

export const Receipt = forwardRef<HTMLDivElement, Props>(function Receipt(
  { stats, periodLabel, name, personality, palette, issued },
  ref,
) {
  const seed = stats.bookCount * 7919 + stats.pages * 31 + stats.authorCount
  const cardNo = String(seed % 1_000_000).padStart(6, '0')
  const vars = {
    '--bg': palette.bg,
    '--card': palette.card,
    '--ink': palette.ink,
    '--accent': palette.accent,
  } as CSSProperties

  const notes: string[] = []
  if (stats.genreBasis < stats.bookCount) notes.push(`Genres from ${stats.genreBasis} of ${stats.bookCount} books`)
  if (stats.booksWithoutPages) notes.push(`${stats.booksWithoutPages} without a page count`)

  return (
    <div ref={ref} className="story" style={vars}>
      <div className="rc-card">
        <div className="rc-hole" />
        <div className="rc-stamp-date">READ ✓ {periodLabel}</div>
        <h2 className="rc-title">Book Wrapped</h2>
        <div className="rc-sub">Reading receipt · {periodLabel}</div>

        <div className="rc-meta">
          <span className="rc-clip">Borrower: {name.trim() || 'A Reader'}</span>
          <span>No. {cardNo}</span>
        </div>
        <div className="rc-meta">
          <span>Issued: {issued}</span>
        </div>

        <div className="rc-rule rc-rule-double" />
        <div className="rc-row rc-head">
          <span>Item</span>
          <span>Qty</span>
        </div>
        <Row label="Books read" value={num(stats.bookCount)} />
        <Row label="Pages turned" value={num(stats.pages)} />
        <Row label="Authors" value={num(stats.authorCount)} />
        <Row label="Genres" value={stats.genreBasis ? num(stats.genreCount) : '—'} />

        <div className="rc-rule" />
        <Detail label="Top genre" value={stats.topGenre?.name ?? 'Not on file'} extra={stats.topGenre ? `×${stats.topGenre.count}` : undefined} />
        <Detail label="Top author" value={stats.topAuthor?.name ?? '—'} extra={stats.topAuthor ? `×${stats.topAuthor.count}` : undefined} />
        {stats.longest && <Detail label="Longest read" value={stats.longest.title} extra={`${num(stats.longest.pages)}pp`} />}
        {stats.shortest && <Detail label="Shortest read" value={stats.shortest.title} extra={`${num(stats.shortest.pages)}pp`} />}

        <div className="rc-rule" />
        <div className="rc-persona">
          <div className="rc-stamp">
            <div className="rc-stamp-label">Reader personality</div>
            <div className="rc-stamp-name">{personality.name}</div>
            {personality.edition && <div className="rc-stamp-label">{personality.edition}</div>}
          </div>
          <p className="rc-blurb">{personality.blurb}</p>
        </div>

        <div className="rc-barcode">
          {bars(seed, 56).map((w, i) => (
            <span key={i} style={{ width: w, opacity: i % 2 ? 0 : 1 }} />
          ))}
        </div>
        <div className="rc-foot">Thank you for reading · No late fees</div>
        {notes.length > 0 && <div className="rc-note">{notes.join(' · ')}</div>}
        <div className="rc-tear" />
      </div>
      <div className="story-tag">#BookWrapped</div>
    </div>
  )
})
