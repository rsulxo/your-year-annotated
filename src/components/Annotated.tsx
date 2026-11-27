import { Fragment, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type Ref } from 'react'
import { countEvent } from '../lib/analytics'
import { HASHTAG, SITE_NAME, SITE_URL } from '../lib/brand'
import { passageFor, tabsFor, type GenreTab, type Mark, type Passage } from '../lib/passage'
import type { Personality } from '../lib/personality'
import { canShareImages, download, freezeLines, renderPng, shareImage } from '../lib/share'
import { styleOf } from '../lib/typeStyle'
import type { ShelfBook, Stats } from '../lib/types'
import { Footer } from './Footer'
import './annotated.css'

const num = (n: number) => n.toLocaleString('en-GB')

/** What the page sits on. The ink is the colour of anything written straight onto the desk. */
const DESKS = [
  { label: 'Blush', colour: '#F4B6C6', ink: '#3d3a4b' },
  { label: 'Lilac', colour: '#CDB9F0', ink: '#3d3a4b' },
  { label: 'Mint', colour: '#B5E3CB', ink: '#3d3a4b' },
  { label: 'Butter', colour: '#FFE48F', ink: '#3d3a4b' },
  { label: 'Plum', colour: '#453A59', ink: '#fffdf8' },
  { label: 'Forest', colour: '#1F4238', ink: '#fffdf8' },
]
type Desk = (typeof DESKS)[number]

/** Sticky-tab colours, one per genre in the tab key. */
const TAB_COLOURS = ['#F4A7BB', '#BBA4EC', '#9FDCC0', '#FFE27A']

const deskStyle = (desk: Desk) => ({ '--desk': desk.colour, '--desk-ink': desk.ink }) as CSSProperties

/** The coloured tabs stuck down the edge of the page. */
function EdgeTabs({ tabs }: { tabs: GenreTab[] }) {
  return (
    <div className="edge" aria-hidden="true">
      {tabs.map((t, i) => <i key={t.genre} style={{ backgroundColor: TAB_COLOURS[i] }} />)}
    </div>
  )
}

/** Text with each word in its own element, so the image's line breaks can be pinned (see freezeLines). */
function Words({ text }: { text: string }) {
  return <>{text.split(/(\s+)/).map((part, i) => (part.trim() ? <span key={i} className="w">{part}</span> : part))}</>
}

function PageHead({ passage, year, pinned = false }: { passage: Passage; year: number; pinned?: boolean }) {
  return (
    <>
      <p className="leaf-running" aria-hidden="true"><span>{SITE_NAME}</span><span>{year}</span></p>
      <p className="chapter">Chapter {year}</p>
      <h2 className="chapter-title">{pinned ? <Words text={passage.heading} /> : passage.heading}</h2>
      <div className="rule" aria-hidden="true" />
    </>
  )
}

interface Props {
  books: ShelfBook[]
  stats: Stats
  personality: Personality
  year: number
  onRestart: () => void
}

/** The year as a page from a novel: tap a highlight to read the note beside it. */
export function Annotated({ books, stats, personality, year, onRestart }: Props) {
  const { main, habit } = personality
  const passage = useMemo(() => passageFor(stats, personality, year), [stats, personality, year])
  const tabs = useMemo(() => tabsFor(books), [books])

  const [read, setRead] = useState<string[]>([]) // notes that have been opened
  const [openTab, setOpenTab] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [desk, setDesk] = useState(DESKS[0])
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const [notice, setNotice] = useState('')
  const [shareable] = useState(canShareImages)
  const shot = useRef<HTMLDivElement>(null)

  const total = passage.marks.length
  const toggle = (id: string) => setRead((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))
  const onKey = (e: KeyboardEvent, id: string) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    toggle(id)
  }

  const caption = `My ${year} in books, annotated: ${num(stats.bookCount)} books, ${num(stats.pages)} pages, and apparently I’m ${main.name}. Make yours at https://${SITE_URL} ${HASHTAG}`

  const makeImage = async (handle: (blob: Blob, fileName: string) => void | Promise<void>) => {
    if (!shot.current) return
    setSaving(true)
    setFailed(false)
    setNotice('')
    try {
      await document.fonts.ready
      // Hold the line breaks still while the image is drawn, then let them go again.
      const thaw = freezeLines(shot.current)
      let blob: Blob
      try {
        blob = await renderPng(shot.current)
      } finally {
        thaw()
      }
      await handle(blob, `your-year-annotated-${year}.png`)
    } catch {
      setFailed(true)
    } finally {
      setSaving(false)
    }
  }
  const onDownload = () =>
    makeImage((blob, fileName) => {
      download(blob, fileName)
      countEvent('image-downloaded')
    })
  // Phones open their share sheet. Where there is none, the image is copied ready to paste, or saved.
  const onShare = () =>
    makeImage(async (blob, fileName) => {
      countEvent('image-shared')
      if (shareable) return shareImage(blob, fileName, caption)
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
        setNotice('Image copied. Paste it into your post.')
      } catch {
        download(blob, fileName)
        setNotice('This browser cannot share directly, so the image was saved instead.')
      }
    })

  return (
    <main className="page result" style={deskStyle(desk)}>
      <header className="result-head">
        <p className="eyebrow">{SITE_NAME} · {year}</p>
        <h1>Here’s your page</h1>
        <p className="result-hint">Tap anything highlighted to read the note beside it.</p>
      </header>

      <section className="desk" aria-label={`Your ${year} in books`}>
        <article className="leaf">
          <EdgeTabs tabs={tabs} />
          <PageHead passage={passage} year={year} />
          {passage.paragraphs.map((para, p) => {
            const open = para.pieces.filter((piece): piece is Mark => typeof piece !== 'string' && read.includes(piece.id))
            return (
              <Fragment key={para.id}>
                <p className={`prose${p === 0 ? ' prose-first' : ''}`}>
                  {para.pieces.map((piece, i) =>
                    typeof piece === 'string' ? (
                      piece
                    ) : (
                      <span
                        key={i}
                        role="button"
                        tabIndex={0}
                        className={`mark mark-${piece.tint}${piece.title ? ' mark-title' : ''}${read.includes(piece.id) ? ' on' : ''}`}
                        aria-expanded={read.includes(piece.id)}
                        onClick={() => toggle(piece.id)}
                        onKeyDown={(e) => onKey(e, piece.id)}
                      >
                        {piece.text}
                      </span>
                    ),
                  )}
                </p>
                <div aria-live="polite">
                  {open.map((m) => <p key={m.id} className={`note note-${m.tint}`}>{m.note}</p>)}
                </div>
              </Fragment>
            )
          })}
          <p className="folio" aria-hidden="true">{year - 2000}</p>
        </article>
      </section>

      <p className="found">
        <span aria-live="polite">{read.length === total ? 'Every note read. A proper annotator.' : `${read.length} of ${total} notes read`}</span>
        {read.length < total && <button className="link" onClick={() => setRead(passage.marks.map((m) => m.id))}>Show them all</button>}
      </p>

      <section className="panel plate" style={{ backgroundColor: styleOf(main.name).colour }} aria-labelledby="plate-title">
        <p className="plate-ex">Ex libris{name.trim() ? ` ${name.trim()}` : ''}</p>
        <p className="eyebrow">Your reader type</p>
        <h2 id="plate-title">{main.name}</h2>
        <p className="plate-line">{main.line}</p>
        <p>{main.meaning}</p>
        <p className="plate-why"><b>How we know:</b> {main.why}</p>
        {habit && <p className="plate-why"><b>Also {habit.name}:</b> {habit.meaning} {habit.why}</p>}
      </section>

      {tabs.length > 0 && (
        <section className="panel key" aria-labelledby="key-title">
          <h2 id="key-title">Tab key</h2>
          <p>What the coloured tabs down the side of your page stand for. Tap one to see the books filed under it.</p>
          <ul>
            {tabs.map((t, i) => (
              <li key={t.genre}>
                <button aria-expanded={openTab === t.genre} onClick={() => setOpenTab(openTab === t.genre ? null : t.genre)}>
                  <i style={{ backgroundColor: TAB_COLOURS[i] }} aria-hidden="true" />
                  <span>{t.genre}</span>
                  <span className="key-count">{t.count} {t.count === 1 ? 'book' : 'books'}</span>
                </button>
                {openTab === t.genre && (
                  <ul className="key-titles">
                    {t.titles.map((title, n) => <li key={n}>{title}</li>)}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="keep" aria-labelledby="keep-title">
        <h2 id="keep-title">Keep your page</h2>
        <div className="swatches" role="group" aria-label="Desk colour">
          {DESKS.map((d) => (
            <button
              key={d.label}
              className={d === desk ? 'on' : ''}
              style={{ backgroundColor: d.colour }}
              aria-label={d.label}
              aria-pressed={d === desk}
              title={d.label}
              onClick={() => setDesk(d)}
            />
          ))}
        </div>
        <label className="field">
          <span>Your name on the image (optional)</span>
          <input value={name} maxLength={20} autoComplete="given-name" enterKeyHint="done" onChange={(e) => setName(e.target.value)} />
        </label>
        <button className="btn btn-solid" disabled={saving} onClick={onShare}>{saving ? 'Preparing…' : 'Share my page'}</button>
        <button className="btn" disabled={saving} onClick={onDownload}>Download my page</button>
        {notice && <p className="small" role="status">{notice}</p>}
        {failed && <p className="small" role="alert">The image could not be created in this browser.</p>}
        <button className="link" onClick={onRestart}>Try another file</button>
      </section>

      <Footer />

      {/* Laid out off screen at full size, only so it can be turned into an image. */}
      <div className="shots" aria-hidden="true">
        <Shot innerRef={shot} passage={passage} tabs={tabs} personality={personality} year={year} name={name} desk={desk} />
      </div>
    </main>
  )
}

interface ShotProps {
  passage: Passage
  tabs: GenreTab[]
  personality: Personality
  year: number
  name?: string
  desk?: Desk
  innerRef?: Ref<HTMLDivElement>
}

/** The shareable image, 360 x 640 on the page and 1080 x 1920 once exported. */
export function Shot({ passage, tabs, personality, year, name = '', desk = DESKS[0], innerRef }: ShotProps) {
  const { main } = personality
  // "Asha’s 2026 in books" when a name is given, "My 2026 in books" when not.
  const whose = name.trim() ? `${name.trim()}’s` : 'My'
  // The image keeps to the main story; the habits paragraph stays on the page itself.
  const paragraphs = passage.paragraphs.filter((para) => para.id !== 'habits')

  // Shrink the type a little at a time until the words fit the page.
  const room = useRef<HTMLDivElement>(null)
  const words = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const fit = () => {
      if (!room.current || !words.current) return
      let size = 12.8
      room.current.style.setProperty('--fs', `${size}px`)
      while (words.current.offsetHeight > room.current.clientHeight && size > 9.5) {
        size -= 0.3
        room.current.style.setProperty('--fs', `${size}px`)
      }
    }
    fit()
    document.fonts.ready.then(fit)
  }, [passage, tabs, name])

  return (
    <div className="shot" ref={innerRef} style={deskStyle(desk)}>
      <p className="shot-top"><Words text={`${whose} ${year} in books,`} /> <em className="w">annotated</em></p>
      <div className="shot-stack">
        <div className="leaf shot-leaf">
          <EdgeTabs tabs={tabs} />
          <PageHead passage={passage} year={year} pinned />
          <div className="shot-text" ref={room}>
            <div ref={words}>
            {paragraphs.map((para, p) => {
              // One note a paragraph: enough to look scribbled on, not so many the page is hard to read.
              // An asterisk on the highlight and on the note shows which phrase the note belongs to.
              const noted = para.pieces.filter((piece): piece is Mark => typeof piece !== 'string')
              const note = noted.find((m) => m.id === 'pages' || m.id === 'favourite') ?? noted[0]
              return (
                <Fragment key={para.id}>
                  <p className={`prose${p === 0 ? ' prose-first' : ''}`}>
                    {para.pieces.map((piece, i) =>
                      typeof piece === 'string' ? <Words key={i} text={piece} /> : <span key={i} className={`mark mark-${piece.tint}${piece.title ? ' mark-title' : ''}`}><Words text={piece.text} />{piece === note && <span className="star">*</span>}</span>,
                    )}
                  </p>
                  {note && <p className={`note note-${note.tint}`}><span className="star">*</span><Words text={note.note} /></p>}
                </Fragment>
              )
            })}
            </div>
          </div>
          <div className="shot-end">
            <p className="sticker" style={{ backgroundColor: styleOf(main.name).colour }}><i>Reader type</i><b><Words text={main.name} /></b></p>
            {tabs.length > 0 && (
              <ul className="shot-key">
                {tabs.slice(0, 3).map((t, i) => (
                  <li key={t.genre}><i style={{ backgroundColor: TAB_COLOURS[i] }} /><Words text={t.genre} /> <b className="w">{t.count}</b></li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
      <div className="shot-foot">
        <p>Make yours at <b>{SITE_URL}</b></p>
        <p className="shot-tag">{HASHTAG}</p>
      </div>
    </div>
  )
}
