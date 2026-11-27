import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { HASHTAG, SITE_NAME } from '../lib/brand'
import type { Personality } from '../lib/personality'
import { fortunesFor, yearReading, yearSummary } from '../lib/reading'
import { canShareImages, download, renderPng, shareImage } from '../lib/share'
import { artFor, yearArtFor } from '../lib/typeCards'
import type { ShelfBook, Stats } from '../lib/types'
import { Footer } from './Footer'
import { CardBack, FortuneCard, TypeCard, YearCard } from './TarotCard'
import './reading.css'

const num = (n: number) => n.toLocaleString('en-GB')
/** Table colours: all dark, so the cards stay the brightest thing in the picture. */
const CLOTHS = [
  { label: 'Plum', colour: '#453A59' },
  { label: 'Midnight', colour: '#1E2A4F' },
  { label: 'Forest', colour: '#1F4238' },
  { label: 'Wine', colour: '#5A2233' },
  { label: 'Deep sea', colour: '#17414C' },
  { label: 'Ink', colour: '#26232E' },
]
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
  // What the reader sees is the tarot card itself; the type keys stay behind the scenes.
  const cardName = artFor(main.name).name
  const crossName = habit ? artFor(habit.name).name : ''
  const yearName = yearArtFor(stats.bookCount).name
  const fortunes = useMemo(() => fortunesFor(stats, personality, books, year), [stats, personality, books, year])

  const [dealt, setDealt] = useState(false)
  const [turned, setTurned] = useState(0) // how many cards are face up
  const [focus, setFocus] = useState<number | null>(null)
  const [draw, setDraw] = useState(0)
  const [name, setName] = useState('')
  const [cloth, setCloth] = useState(CLOTHS[0].colour)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const [notice, setNotice] = useState('')
  const [shareable] = useState(canShareImages)
  const shot = useRef<HTMLDivElement>(null)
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
  const faces: ReactNode[] = [<YearCard key="year" bookCount={stats.bookCount} />, <TypeCard key="type" personality={personality} />, <FortuneCard key="fortune" fortune={fortune} />]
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

  const caption = `The cards have spoken: my ${year} reading card is ${cardName}. ${num(stats.bookCount)} books, ${num(stats.pages)} pages. ${HASHTAG}`
  const summary = yearSummary(stats, personality)

  // One image: the whole spread on the table, with the summary beneath.
  const makeImage = async (handle: (blob: Blob, fileName: string) => void | Promise<void>) => {
    if (!shot.current) return
    setSaving(true)
    setFailed(false)
    setNotice('')
    try {
      await document.fonts.ready
      await handle(await renderPng(shot.current), `shelf-portrait-${year}.png`)
    } catch {
      setFailed(true)
    } finally {
      setSaving(false)
    }
  }
  const onDownload = () => makeImage(download)
  // Phones open their share sheet. Where there is none, the image is copied ready to paste, or saved.
  const onShare = () =>
    makeImage(async (blob, fileName) => {
      if (shareable) return shareImage(blob, fileName, caption)
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
        setNotice('Image copied. Paste it into your post.')
      } catch {
        download(blob, fileName)
        setNotice('This browser cannot share directly, so the image was saved instead.')
      }
    })

  const hint = !dealt
    ? 'Three cards will be dealt: what you read, who you are, and what comes next.'
    : turned === 0
      ? 'Turn over your first card.'
      : turned < 3
        ? `Now the ${turned === 1 ? 'second' : 'third'} card. Tap any open card to read it again.`
        : 'Your reading is complete. Tap any card to read it again.'

  return (
    <main className="reading" style={{ '--cloth': cloth } as CSSProperties}>
      {/* While a card is open, everything behind it is out of reach of the keyboard and screen readers. */}
      <div className="stage" inert={isOpen}>
      <p className="eyebrow">{SITE_NAME} · {year}</p>
      <h1 className="reading-title">{allTurned ? <>Your card is <em>{cardName}</em></> : 'Your reading awaits'}</h1>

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
        <section className="summary rise" aria-labelledby="summary-title">
          <h2 id="summary-title">Your year, in short</h2>
          <p>{summary}</p>
          <p className="next"><b>What comes next:</b> {fortune.title}.</p>
        </section>
      )}

      {allTurned && (
        <section className="keep rise">
          <div className="swatches" role="group" aria-label="Table colour">
            {CLOTHS.map((c) => (
              <button
                key={c.label}
                className={c.colour === cloth ? 'on' : ''}
                style={{ backgroundColor: c.colour }}
                aria-label={c.label}
                aria-pressed={c.colour === cloth}
                title={c.label}
                onClick={() => setCloth(c.colour)}
              />
            ))}
          </div>
          <label className="field">
            <span>Your name on the image (optional)</span>
            <input value={name} maxLength={20} autoComplete="given-name" enterKeyHint="done" onChange={(e) => setName(e.target.value)} />
          </label>
          <button className="btn btn-solid" disabled={saving} onClick={onShare}>
            {saving ? 'Preparing…' : 'Share my reading'}
          </button>
          <button className="btn" disabled={saving} onClick={onDownload}>Download my reading</button>
          {notice && <p className="small" role="status">{notice}</p>}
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
                <h2>{yearName}</h2>
                <p>{yearReading(stats)}</p>
                {stats.longest?.pages && <p className="aside">Your longest journey was {stats.longest.title}, at {num(stats.longest.pages)} pages.</p>}
              </div>
            )}
            {focus === 1 && (
              <div className="words">
                <h2>{cardName}</h2>
                <p className="motto">{main.line}</p>
                <p>{main.meaning}</p>
                <p className="aside"><b>Why the cards say so:</b> {main.why}</p>
                {habit && <p className="aside"><b>Crossed by {crossName}:</b> {habit.meaning} {habit.why}</p>}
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
        <div className="shot" ref={shot}>
          <p className="shot-top">{whose} {year} reading</p>
          <div className="shot-spread">
            {faces.map((face, i) => (
              <div className="shot-col" key={i}>
                <div className="shot-mini"><span className="scale">{face}</span></div>
                <span className="shot-cap"><i>{POSITIONS[i]}</i><b>{[yearName, cardName, fortune.title][i]}</b></span>
              </div>
            ))}
          </div>
          <div className="shot-words">
          <h2 className={`shot-name${cardName.length > 16 ? ' shot-name-long' : ''}`}>{cardName}</h2>
          <p className="shot-line">{main.line}</p>
          <p className="shot-summary">{summary}</p>
          <p className="shot-next"><b>What comes next:</b> {fortune.title}.</p>
          </div>
          <p className="shot-foot">{HASHTAG}</p>
        </div>
      </div>
    </main>
  )
}
