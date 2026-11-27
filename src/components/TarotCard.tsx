import type { CSSProperties } from 'react'
import type { Personality } from '../lib/personality'
import type { Fortune } from '../lib/reading'
import { artFor, yearArtFor, type CardArt } from '../lib/typeCards'
import { styleOf } from '../lib/typeStyle'

interface FrameProps {
  art: CardArt
  kicker: string
  title: string
  tint: string
}

/** One card: the original tarot illustration, mounted on card stock with our title beneath. 260 x 450. */
function Frame({ art, kicker, title, tint }: FrameProps) {
  return (
    <div className="tc" style={{ '--tint': tint } as CSSProperties}>
      <div className="tc-in">
        <div className="tc-art">
          <img src={`${import.meta.env.BASE_URL}cards/${art.slug}.jpg`} alt={`${art.name}, a tarot card illustrated by Pamela Colman Smith`} draggable={false} />
        </div>
        <div className={`tc-title${title.length > 17 ? ' tc-title-long' : ''}`}>{title}</div>
        <div className="tc-kicker">{kicker}</div>
      </div>
    </div>
  )
}

/** The year just gone; which card depends on how many books were read. */
export function YearCard({ bookCount }: { bookCount: number }) {
  const art = yearArtFor(bookCount)
  return <Frame art={art} kicker="The past" title={art.name} tint="#FFF1B8" />
}

/** The reader's own card, shown under its real name. */
export function TypeCard({ personality }: { personality: Personality }) {
  const { main } = personality
  const art = artFor(main.name)
  return <Frame art={art} kicker="Your nature" title={art.name} tint={styleOf(main.name).colour} />
}

/** The fortune. */
export function FortuneCard({ fortune }: { fortune: Fortune }) {
  return <Frame art={fortune.card} kicker="Your fortune" title={fortune.title} tint="#C8EBD9" />
}

/** The patterned back every card shares. */
export function CardBack() {
  return (
    <div className="tb">
      <div className="tb-in"><i /></div>
    </div>
  )
}
