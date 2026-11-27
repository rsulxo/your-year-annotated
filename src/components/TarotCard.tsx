import type { CSSProperties, ReactNode } from 'react'
import type { Personality } from '../lib/personality'
import { roman, yearCardTitle, type Fortune } from '../lib/reading'
import { styleOf } from '../lib/typeStyle'
import type { Stats } from '../lib/types'
import { symbolFor } from '../lib/typeSymbols'
import { Symbol } from './symbols'

const num = (n: number) => n.toLocaleString('en-GB')

interface FrameProps {
  numeral: string
  kicker: string
  title: string
  tint: string
  children: ReactNode
}

/** The printed face shared by every card: numeral, arched picture, title. 260 x 450. */
function Frame({ numeral, kicker, title, tint, children }: FrameProps) {
  return (
    <div className="tc" style={{ '--tint': tint } as CSSProperties}>
      <div className="tc-in">
        <div className="tc-num">{numeral}</div>
        <div className="tc-art">{children}</div>
        <div className={`tc-title${title.length > 17 ? ' tc-title-long' : ''}`}>{title}</div>
        <div className="tc-kicker">{kicker}</div>
      </div>
    </div>
  )
}

/** The year, counted out: "Eighteen of Books". */
export function YearCard({ stats }: { stats: Stats }) {
  return (
    <Frame numeral={roman(stats.bookCount)} kicker="The past" title={yearCardTitle(stats)} tint="#FFF1B8">
      <div className="tc-year">
        <b className={stats.bookCount > 99 ? 'tc-year-small' : undefined}>{num(stats.bookCount)}</b>
        <span>{stats.bookCount === 1 ? 'book' : 'books'}</span>
        <dl>
          <div><dd>{num(stats.pages)}</dd><dt>pages</dt></div>
          <div><dd>{num(stats.authorCount)}</dd><dt>authors</dt></div>
          <div><dd>{stats.genreBasis ? stats.genreCount : '—'}</dd><dt>genres</dt></div>
        </dl>
      </div>
    </Frame>
  )
}

/** The reader type, numbered within the set of twenty. */
export function TypeCard({ personality }: { personality: Personality }) {
  const { main } = personality
  const type = styleOf(main.name)
  return (
    <Frame numeral={roman(type.number)} kicker="Your nature" title={main.name} tint={type.colour}>
      <Symbol name={symbolFor(main.name)} size={132} />
    </Frame>
  )
}

/** The fortune, numbered with the year to come. */
export function FortuneCard({ fortune, year }: { fortune: Fortune; year: number }) {
  return (
    <Frame numeral={roman(year + 1)} kicker="Your fortune" title={fortune.title} tint="#C8EBD9">
      <Symbol name={fortune.symbol} size={132} />
    </Frame>
  )
}

/** The patterned back every card shares. */
export function CardBack() {
  return (
    <div className="tb">
      <div className="tb-in">
        <Symbol name="star" size={54} />
      </div>
    </div>
  )
}
