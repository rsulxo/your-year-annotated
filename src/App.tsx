import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import { Receipt } from './components/Receipt'
import { HASHTAG, SITE_NAME } from './lib/brand'
import { loadCache, lookupBooks } from './lib/openLibrary'
import { ExportError, parseExport } from './lib/parse'
import { personalityFor, type Trait } from './lib/personality'
import { sampleLibrary } from './lib/sample'
import { canShareImages, download, renderPng, shareImage, SHOT_WIDTH, STORY_HEIGHT } from './lib/share'
import { booksIn, computeStats, yearsIn } from './lib/stats'
import type { Library, Lookup, Period } from './lib/types'

type Layout = 'receipt' | 'story'

const BACKGROUNDS = [
  { id: 'pink', label: 'Pink', color: '#F9C6D3' },
  { id: 'lavender', label: 'Lavender', color: '#D9C8F5' },
  { id: 'mint', label: 'Mint', color: '#C8EBD9' },
  { id: 'butter', label: 'Butter', color: '#FFF1B8' },
]

/** Room for the receipt inside the 640px story, leaving space for the hashtag. */
const STORY_ROOM = 572

function defaultPeriod(library: Library): Period {
  const years = yearsIn(library.books)
  const thisYear = new Date().getFullYear()
  if (years.includes(thisYear)) return thisYear
  return years[0] ?? 'all'
}

const today = () =>
  new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase()

const Explainer = ({ kicker, trait }: { kicker: string; trait: Trait }) => (
  <article className="explain-card">
    <p className="explain-kicker">{kicker}</p>
    <h3>What is {trait.name}?</h3>
    <p>{trait.meaning}</p>
    <p className="explain-why"><b>Why you got it:</b> {trait.why}</p>
  </article>
)

export default function App() {
  const [library, setLibrary] = useState<Library | null>(null)
  const [period, setPeriod] = useState<Period>('all')
  const [lookups, setLookups] = useState<Record<string, Lookup>>(loadCache)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [name, setName] = useState('')
  const [bgId, setBgId] = useState(BACKGROUNDS[0].id)
  const [layout, setLayout] = useState<Layout>('receipt')
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)
  const [image, setImage] = useState<Blob | null>(null)
  const [toast, setToast] = useState('')
  const [scale, setScale] = useState(1)
  const [shotHeight, setShotHeight] = useState(STORY_HEIGHT)
  const [fit, setFit] = useState(1)
  const [issued] = useState(today)
  const [shareable] = useState(canShareImages)

  const shotRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)

  const bg = BACKGROUNDS.find((b) => b.id === bgId) ?? BACKGROUNDS[0]
  const stats = useMemo(() => (library ? computeStats(library, period, lookups) : null), [library, period, lookups])
  const personality = useMemo(() => (stats ? personalityFor(stats) : null), [stats])
  const years = useMemo(() => (library ? yearsIn(library.books) : []), [library])
  const periodLabel = period === 'all' ? 'ALL TIME' : String(period)
  const printing = progress !== null
  const undated = library ? library.books.filter((b) => b.year === null).length : 0
  const fileName = `readceipt-${period}${layout === 'story' ? '-story' : ''}.png`

  // Fetch genres for the books in the chosen period.
  useEffect(() => {
    if (!library) return
    const controller = new AbortController()
    lookupBooks(booksIn(library.books, period), (done, total) => setProgress({ done, total }), controller.signal).then((cache) => {
      if (controller.signal.aborted) return
      setLookups({ ...cache })
      setProgress(null)
    })
    return () => controller.abort()
  }, [library, period])

  // Fit the preview to narrow screens, and the receipt inside the story frame.
  useLayoutEffect(() => {
    const frame = frameRef.current
    const shot = shotRef.current
    const inner = innerRef.current
    if (!frame || !shot || !inner) return
    const measure = () => {
      setScale(Math.min(1, frame.clientWidth / SHOT_WIDTH))
      setShotHeight(shot.offsetHeight)
      setFit(Math.min(1, STORY_ROOM / inner.offsetHeight))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(frame)
    observer.observe(shot)
    observer.observe(inner)
    return () => observer.disconnect()
  }, [library, printing, layout])

  // Pre-render the image so download and share respond straight away.
  useEffect(() => {
    if (!stats || printing) return
    let cancelled = false
    const timer = setTimeout(async () => {
      await document.fonts.ready
      if (cancelled || !shotRef.current) return
      try {
        const blob = await renderPng(shotRef.current)
        if (!cancelled) setImage(blob)
      } catch {
        if (!cancelled) setToast('Could not create the image in this browser.')
      }
    }, 350)
    return () => {
      cancelled = true
      clearTimeout(timer)
      setImage(null)
    }
  }, [stats, printing, name, bgId, layout, periodLabel, fit])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(''), 5000)
    return () => clearTimeout(timer)
  }, [toast])

  const open = (next: Library) => {
    setError('')
    setProgress({ done: 0, total: 0 })
    setPeriod(defaultPeriod(next))
    setLibrary(next)
  }

  const choosePeriod = (next: Period) => {
    if (next === period) return
    setProgress({ done: 0, total: 0 })
    setPeriod(next)
  }

  const readFile = async (file: File | undefined) => {
    if (!file) return
    try {
      open(parseExport(await file.text()))
    } catch (err) {
      setError(err instanceof ExportError ? err.message : 'That file could not be read.')
    }
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    readFile(e.dataTransfer.files[0])
  }

  if (!library || !stats || !personality) {
    return (
      <main className="page">
        <header className="hero">
          <div className="hero-dots" aria-hidden="true"><i /><i /><i /><i /></div>
          <h1>{SITE_NAME}</h1>
          <p className="lede">Your year in books, rung up as a receipt.</p>
        </header>

        <label
          className={`drop${dragging ? ' drop-over' : ''}`}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <input type="file" accept=".csv,text/csv" onChange={(e: ChangeEvent<HTMLInputElement>) => readFile(e.target.files?.[0])} />
          <span className="drop-icon" aria-hidden="true">🧾</span>
          <span className="drop-title">Drop your export here</span>
          <span className="drop-sub">or tap to choose a Goodreads or StoryGraph .csv</span>
        </label>
        {error && <p className="error" role="alert">{error}</p>}

        <p className="lock">Your data never leaves your browser 🔒</p>

        <details className="howto">
          <summary>How to export from Goodreads</summary>
          <ol>
            <li>On goodreads.com (the website, not the app) open <b>My Books</b>.</li>
            <li>Under <b>Tools</b> choose <b>Import and export</b>, then <b>Export Library</b>.</li>
            <li>Download the file when the link appears and drop it above.</li>
          </ol>
        </details>
        <details className="howto">
          <summary>How to export from StoryGraph</summary>
          <ol>
            <li>Open <b>Manage Account</b> from your profile menu.</li>
            <li>Scroll to <b>Manage Your Data</b> and choose <b>Export StoryGraph Library</b>.</li>
            <li>Press <b>Generate export</b>, download the file and drop it above.</li>
          </ol>
        </details>

        <button className="link" onClick={() => open(sampleLibrary)}>No file yet? Try a sample</button>

        <p className="small">
          Your file is read on this device and never uploaded. To work out genres, book titles, authors and ISBNs are looked up on Open Library.
        </p>
      </main>
    )
  }

  const { main, habit } = personality
  const caption = `My ${period === 'all' ? 'all-time' : period} in books: ${stats.bookCount} books, ${stats.pages.toLocaleString('en-GB')} pages. I'm ${main.name}. ${HASHTAG}`

  return (
    <main className="page">
      <header className="bar">
        <h1 className="bar-title">{SITE_NAME}</h1>
      </header>

      {(years.length > 1 || period === 'all' || undated > 0) && (
        <div className="chips" role="group" aria-label="Period">
          {years.map((y) => (
            <button key={y} className={`chip${period === y ? ' chip-on' : ''}`} onClick={() => choosePeriod(y)}>{y}</button>
          ))}
          <button className={`chip${period === 'all' ? ' chip-on' : ''}`} onClick={() => choosePeriod('all')}>All time</button>
        </div>
      )}
      {period !== 'all' && undated > 0 && (
        <p className="small">
          {undated === 1 ? '1 book has no read date and only counts' : `${undated} books have no read date and only count`} in All time.
        </p>
      )}

      {printing ? (
        <div className="printer" aria-live="polite">
          <div className="printer-slot" />
          <div className="printer-paper" style={{ height: 40 + 160 * (progress.total ? progress.done / progress.total : 0) }}>
            <span>Printing…</span>
          </div>
          <p>{progress.total ? `Finding genres: ${progress.done} of ${progress.total} books` : 'Warming up the till'}</p>
        </div>
      ) : (
        <>
          <div className="segmented" role="group" aria-label="Image shape">
            <button className={layout === 'receipt' ? 'seg-on' : ''} onClick={() => setLayout('receipt')}>Full receipt</button>
            <button className={layout === 'story' ? 'seg-on' : ''} onClick={() => setLayout('story')}>Instagram story</button>
          </div>

          <div className="frame" ref={frameRef} style={{ height: shotHeight * scale }}>
            <div className="frame-inner" style={{ transform: `scale(${scale})` }}>
              <div ref={shotRef} className={`shot shot-${layout}`} style={{ backgroundColor: bg.color }}>
                <div
                  ref={innerRef}
                  className="shot-inner"
                  style={layout === 'story' ? { transform: `translate(-50%, -50%) scale(${fit})` } : undefined}
                >
                  <Receipt
                    stats={stats}
                    periodLabel={periodLabel}
                    name={name}
                    personality={personality}
                    issued={issued}
                    maxItems={layout === 'story' ? 6 : 15}
                  />
                </div>
                <div className="shot-tag">{HASHTAG}</div>
              </div>
            </div>
          </div>

          <div className="controls">
            <div className="buttons">
              <button className="btn btn-solid" disabled={!image} onClick={() => image && download(image, fileName)}>
                {image ? (layout === 'story' ? 'Download story (1080×1920)' : 'Download receipt') : 'Preparing image…'}
              </button>
              {shareable && (
                <button className="btn" disabled={!image} onClick={() => image && shareImage(image, fileName, caption).catch(() => setToast('Sharing did not work. Try downloading instead.'))}>
                  Share
                </button>
              )}
              <button className="btn" onClick={() => setLibrary(null)}>Try another file</button>
            </div>

            <div className="swatches" role="group" aria-label="Background colour">
              {BACKGROUNDS.map((b) => (
                <button
                  key={b.id}
                  className={`swatch${b.id === bgId ? ' swatch-on' : ''}`}
                  style={{ backgroundColor: b.color }}
                  aria-label={b.label}
                  title={b.label}
                  onClick={() => setBgId(b.id)}
                />
              ))}
            </div>

            <label className="field">
              <span>Name on the receipt (optional)</span>
              <input value={name} maxLength={22} onChange={(e) => setName(e.target.value)} />
            </label>
          </div>

          <section className="explain" key={main.name + (habit?.name ?? '')}>
            <Explainer kicker="Your reader personality" trait={main} />
            {habit && <Explainer kicker="Your reading habit" trait={habit} />}
          </section>
        </>
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </main>
  )
}
