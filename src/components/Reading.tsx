import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { HASHTAG, SITE_NAME } from '../lib/brand'
import type { Personality } from '../lib/personality'
import { fortunesFor, yearCardTitle, yearReading } from '../lib/reading'
import { canShareImages, download, renderPng, shareImage } from '../lib/share'
import type { ShelfBook, Stats } from '../lib/types'
import { Footer } from './Footer'
import { CardBack, FortuneCard, TypeCard, YearCard } from './TarotCard'
import './reading.css'

const num = (n: number) => n.toLocaleString('en-GB')
const POSITIONS = ['The past', 'Your nature', 'Your fortune']
const NUMERALS = ['I', 'II', 'III']

interface Props {
  books: ShelfBook[]
  stats: Stats
  personality: Personality
  year: number
  onRestart: () => void
}

/** The reading table: deal three cards, turn each one over, read it, keep one. */
export function Reading({ books, stats, personality, year, onRestart }: Props) {
  const { main, habit } = personality
  const fortunes = useMemo(() => fortunesFor(stats, personality, books, year), [stats, personality, books, year])

  const [dealt, setDealt] = useState(false)
  const [turned, setTurned] = useState(0) // how many cards are face up
  const [focus, setFocus] = useState<number | null>(null)
  const [draw, setDraw] = useState(0)
  const [name, setName] = useState('')
  const [saving, setSaving] = useState('')
  const [failed, setFailed] = useState(false)
  const [shareable] = useState(canShareImages)
  const cardShot = useRef<HTMLDivElement>(null)
  const spreadShot = useRef<HTMLDivElement>(null)
  const cardButtons = useRef<(HTMLButtonElement | null)[]>([])
  const tableRef = useRef<HTMLElement>(null)
  const [cardScale, setCardScale] = useState(0.34)

  // Size the three cards so the space at each end of the table equals the space between them.
  useLayoutEffect(() => {
    const table = tableRef.current
    if (!table) return
    const fit = () => {
      const gap = parseFloat(getComputedStyle(table).getPropertyValue('--gap')) || 14
      const room = table.clientWidth - 14 - gap * 4 // 14px is the gold line and its margin, both sides
      setCardScale(Math.min(0.46, Math.max(0.24, room / 3 / 260)))
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(table)
    return () => observer.disconnect()
  }, [])

  const fortune = fortunes[draw % fortunes.length]
  // "Asha’s 2026 in books" when a name is given, "My 2026 in books" when not.
  const whose = name.trim() ? `${name.trim()}’s` : 'My'
  const faces: ReactNode[] = [<YearCard key="year" stats={stats} />, <TypeCard key="type" personality={personality} />, <FortuneCard key="fortune" fortune={fortune} />]
  const allTurned = turned >= 3

  const tap = (i: number) => {
    if (!dealt || i > turned) return
    if (i === turned) setTurned(turned + 1)
    setFocus(i)
  }

  // Closing a card hands keyboard focus back to the card it came from.
  const close = () => {
    const from = focus
    setFocus(null)
    if (from !== null) requestAnimationFrame(() => cardButtons.current[from]?.focus())
  }
  const isOpen = focus !== null
  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFocus((from) => {
          if (from !== null) requestAnimationFrame(() => cardButtons.current[from]?.focus())
          return null
        })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen])

  const caption = `The cards have spoken: in ${year} I was ${main.name}. ${num(stats.bookCount)} books, ${num(stats.pages)} pages. ${HASHTAG}`
  const save = async (which: 'card' | 'spread', how: 'share' | 'download') => {
    const node = which === 'card' ? cardShot.current : spreadShot.current
    if (!node) return
    setSaving(which)
    setFailed(false)
    try {
      await document.fonts.ready
      const blob = await renderPng(node)
      const fileName = `shelf-portrait-${which}-${year}.png`
      if (how === 'share') await shareImage(blob, fileName, caption)
      else download(blob, fileName)
    } catch {
      setFailed(true)
    } finally {
      setSaving('')
    }
  }
  const saveButtons = (which: 'card' | 'spread', label: string) => (
    <>
      {shareable && (
        <button className="btn btn-solid" disabled={!!saving} onClick={() => save(which, 'share')}>
          {saving === which ? 'Preparing…' : `Share ${label}`}
        </button>
      )}
      <button className={`btn${shareable ? '' : ' btn-solid'}`} disabled={!!saving} onClick={() => save(which, 'download')}>
        {saving === which && !shareable ? 'Preparing…' : `Save ${label}`}
      </button>
    </>
  )

  const hint = !dealt
    ? 'Three cards will be dealt: what you read, who you are, and what comes next.'
    : turned === 0
      ? 'Turn over your first card.'
      : turned < 3
        ? `Now the ${turned === 1 ? 'second' : 'third'} card. Tap any open card to read it again.`
        : 'Your reading is complete. Tap any card to read it again.'

  return (
    <main className="reading">
      {/* While a card is open, everything behind it is out of reach of the keyboard and screen readers. */}
      <div className="stage" inert={isOpen}>
      <p className="eyebrow">{SITE_NAME} · {year}</p>
      <h1 className="reading-title">{allTurned ? <>The cards say you are <em>{main.name}</em></> : 'Your reading awaits'}</h1>

      <section ref={tableRef} className={`table${dealt ? ' dealt' : ''}`} style={{ '--s': cardScale } as CSSProperties} aria-label="Your three cards">
        <div className="spread">
          {faces.map((face, i) => {
            const up = i < turned
            const next = dealt && i === turned
            return (
              <div className="slot" key={i}>
                <button
                  ref={(el) => { cardButtons.current[i] = el }}
                  className={`flip flip-${i}${up ? ' flipped' : ''}${next ? ' next' : ''}`}
                  onClick={() => tap(i)}
                  disabled={!dealt || i > turned}
                  aria-label={up ? `Read card ${NUMERALS[i]}, ${POSITIONS[i]}` : `Turn over card ${NUMERALS[i]}, ${POSITIONS[i]}`}
                >
                  <span className="flip-face flip-back" aria-hidden="true"><span className="scale"><CardBack /></span></span>
                  <span className="flip-face flip-front" aria-hidden="true"><span className="scale">{face}</span></span>
                </button>
                <span className="slot-label"><b>{NUMERALS[i]}</b><span>{POSITIONS[i]}</span></span>
              </div>
            )
          })}
        </div>
        {!dealt && <button className="btn btn-gold deal" onClick={() => setDealt(true)}>Deal my cards</button>}
      </section>

      <p className="hint" aria-live="polite">{hint}</p>

      {allTurned && (
        <section className="keep rise">
          <label className="field">
            <span>Your name on the image (optional)</span>
            <input value={name} maxLength={20} autoComplete="given-name" enterKeyHint="done" onChange={(e) => setName(e.target.value)} />
          </label>
          {saveButtons('card', 'my card')}
          <button className="btn" disabled={!!saving} onClick={() => save('spread', shareable ? 'share' : 'download')}>
            {saving === 'spread' ? 'Preparing…' : `${shareable ? 'Share' : 'Save'} the whole spread`}
          </button>
          {failed && <p className="small" role="alert">The image could not be created in this browser.</p>}
          <button className="link" onClick={onRestart}>Try another file</button>
        </section>
      )}

      <Footer />
      </div>

      {focus !== null && (
        <div className="focus" role="dialog" aria-modal="true" aria-label={`Card ${NUMERALS[focus]}, ${POSITIONS[focus]}`}>
          <div className="focus-in">
            <p className="eyebrow">{NUMERALS[focus]} · {POSITIONS[focus]}</p>
            <div className="big" key={`${focus}-${draw}`}>
              <span className="scale">{faces[focus]}</span>
            </div>

            {focus === 0 && (
              <div className="words">
                <h2>{yearCardTitle(stats)}</h2>
                <p>{yearReading(stats)}</p>
                {stats.longest?.pages && <p className="aside">Your longest journey was {stats.longest.title}, at {num(stats.longest.pages)} pages.</p>}
              </div>
            )}
            {focus === 1 && (
              <div className="words">
                <h2>{main.name}</h2>
                <p className="motto">{main.line}</p>
                <p>{main.meaning}</p>
                <p className="aside"><b>Why the cards say so:</b> {main.why}</p>
                {habit && <p className="aside"><b>Crossed by {habit.name}:</b> {habit.meaning} {habit.why}</p>}
              </div>
            )}
            {focus === 2 && (
              <div className="words">
                <h2>{fortune.title}</h2>
                <p>{fortune.text}</p>
                {fortunes.length > 1 && (
                  <button className="btn" onClick={() => setDraw(draw + 1)}>Draw another fortune</button>
                )}
              </div>
            )}

            <button className="btn btn-solid" autoFocus onClick={close}>
              {turned < 3 ? 'Back to the table' : 'Back to my spread'}
            </button>
          </div>
        </div>
      )}

      {/* Laid out off screen at full size, only so they can be turned into images. */}
      <div className="shots" aria-hidden="true">
        <div className="shot" ref={cardShot}>
          <p className="shot-top">{whose} {year} in books</p>
          <div className="shot-card"><TypeCard personality={personality} /></div>
          <p className="shot-line">{main.line}</p>
          <p className="shot-foot">{num(stats.bookCount)} books · {num(stats.pages)} pages · {HASHTAG}</p>
        </div>
        <div className="shot" ref={spreadShot}>
          <p className="shot-top">{whose} {year} reading</p>
          <div className="shot-spread">
            {faces.map((face, i) => (
              <div className="shot-mini" key={i}><span className="scale">{face}</span></div>
            ))}
          </div>
          <h2 className="shot-name">{main.name}</h2>
          <p className="shot-line">{main.line}</p>
          <p className="shot-fortune"><b>{fortune.title}.</b> {fortune.text}</p>
          <p className="shot-foot">{num(stats.bookCount)} books · {num(stats.pages)} pages · {HASHTAG}</p>
        </div>
      </div>
    </main>
  )
}
