import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import { Receipt } from './components/Receipt'
import { loadCache, lookupBooks } from './lib/openLibrary'
import { PALETTES } from './lib/palettes'
import { ExportError, parseExport } from './lib/parse'
import { personalityFor } from './lib/personality'
import { sampleLibrary } from './lib/sample'
import { download, NETWORKS, renderPng, shareTo, STORY_HEIGHT, STORY_WIDTH, type Network } from './lib/share'
import { booksIn, computeStats, yearsIn } from './lib/stats'
import type { Library, Lookup, Period } from './lib/types'

function defaultPeriod(library: Library): Period {
  const years = yearsIn(library.books)
  const thisYear = new Date().getFullYear()
  if (years.includes(thisYear)) return thisYear
  return years[0] ?? 'all'
}

const today = () =>
  new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase()

export default function App() {
  const [library, setLibrary] = useState<Library | null>(null)
  const [period, setPeriod] = useState<Period>('all')
  const [lookups, setLookups] = useState<Record<string, Lookup>>(loadCache)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [name, setName] = useState('')
  const [paletteId, setPaletteId] = useState(PALETTES[0].id)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)
  const [image, setImage] = useState<Blob | null>(null)
  const [toast, setToast] = useState('')
  const [scale, setScale] = useState(1)
  const [issued] = useState(today)

  const storyRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)

  const palette = PALETTES.find((p) => p.id === paletteId) ?? PALETTES[0]
  const stats = useMemo(() => (library ? computeStats(library, period, lookups) : null), [library, period, lookups])
  const personality = useMemo(() => (stats ? personalityFor(stats) : null), [stats])
  const years = useMemo(() => (library ? yearsIn(library.books) : []), [library])
  const periodLabel = period === 'all' ? 'ALL TIME' : String(period)
  const printing = progress !== null
  const undated = library ? library.books.filter((b) => b.year === null).length : 0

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

  // Keep the preview fitted to narrow screens.
  useLayoutEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    const fit = () => setScale(Math.min(1, frame.clientWidth / STORY_WIDTH))
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(frame)
    return () => observer.disconnect()
  }, [library, printing])

  // Pre-render the image so a share tap can open the share sheet straight away.
  useEffect(() => {
    if (!stats || printing) return
    let cancelled = false
    const timer = setTimeout(async () => {
      await document.fonts.ready
      if (cancelled || !storyRef.current) return
      try {
        const blob = await renderPng(storyRef.current)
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
  }, [stats, printing, name, paletteId, periodLabel])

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

  const caption = stats && personality
    ? `My ${period === 'all' ? 'all-time' : period} Book Wrapped: ${stats.bookCount} books, ${stats.pages.toLocaleString('en-GB')} pages. Reader personality: ${personality.name}. #BookWrapped`
    : ''

  const onShare = async (network: Network) => {
    if (!image) return
    const result = await shareTo(network, image, caption)
    if (result === 'saved-and-copied') setToast('Image saved and copied. Paste it into your post.')
    if (result === 'saved') setToast('Image saved. Attach it to your post.')
  }

  if (!library || !stats || !personality) {
    return (
      <main className="page">
        <header className="hero">
          <p className="eyebrow">Public library of you</p>
          <h1>Book Wrapped</h1>
          <p className="lede">Your year of reading, printed as a library receipt you can share.</p>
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
          <span className="drop-title">Choose your export file</span>
          <span className="drop-sub">Goodreads or StoryGraph .csv</span>
        </label>
        {error && <p className="error" role="alert">{error}</p>}

        <button className="link" onClick={() => open(sampleLibrary)}>No file yet? Try a sample</button>

        <section className="howto">
          <h2>Get your Goodreads file</h2>
          <ol>
            <li>On goodreads.com (the website, not the app) open <b>My Books</b>.</li>
            <li>Under <b>Tools</b> choose <b>Import and export</b>, then <b>Export Library</b>.</li>
            <li>Download the file when the link appears and choose it above.</li>
          </ol>
          <p className="small">StoryGraph: Manage Account → Manage Your Data → Export StoryGraph Library.</p>
        </section>

        <p className="small privacy">
          Your file never leaves your browser. Only book titles, authors and ISBNs are sent to Open Library to find genres.
        </p>
      </main>
    )
  }

  return (
    <main className="page">
      <header className="bar">
        <h1 className="bar-title">Book Wrapped</h1>
        <button className="link" onClick={() => setLibrary(null)}>Start over</button>
      </header>

      <div className="chips" role="group" aria-label="Period">
        {years.map((y) => (
          <button key={y} className={`chip${period === y ? ' chip-on' : ''}`} onClick={() => choosePeriod(y)}>{y}</button>
        ))}
        <button className={`chip${period === 'all' ? ' chip-on' : ''}`} onClick={() => choosePeriod('all')}>All time</button>
      </div>
      {period !== 'all' && undated > 0 && (
        <p className="small">{undated === 1 ? '1 book has no read date and only counts' : `${undated} books have no read date and only count`} in All time.</p>
      )}

      {printing ? (
        <div className="printer" aria-live="polite">
          <div className="printer-slot" />
          <div className="printer-paper" style={{ height: 40 + 160 * (progress.total ? progress.done / progress.total : 0) }}>
            <span>Printing…</span>
          </div>
          <p>{progress.total ? `Finding genres: ${progress.done} of ${progress.total} books` : 'Warming up the printer'}</p>
        </div>
      ) : (
        <>
          <div className="frame" ref={frameRef} style={{ height: STORY_HEIGHT * scale }}>
            <div className="frame-inner" style={{ transform: `scale(${scale})` }}>
              <Receipt ref={storyRef} stats={stats} periodLabel={periodLabel} name={name} personality={personality} palette={palette} issued={issued} />
            </div>
          </div>

          <div className="controls">
            <label className="field">
              <span>Name on the card</span>
              <input value={name} maxLength={22} placeholder="A Reader" onChange={(e) => setName(e.target.value)} />
            </label>

            <div className="swatches" role="group" aria-label="Colours">
              {PALETTES.map((p) => (
                <button
                  key={p.id}
                  className={`swatch${p.id === paletteId ? ' swatch-on' : ''}`}
                  style={{ background: `linear-gradient(135deg, ${p.bg} 50%, ${p.card} 50%)` }}
                  aria-label={p.label}
                  title={p.label}
                  onClick={() => setPaletteId(p.id)}
                />
              ))}
            </div>

            <div className="share">
              {NETWORKS.map((n) => (
                <button key={n.id} className="btn" disabled={!image} onClick={() => onShare(n.id)}>{n.label}</button>
              ))}
              <button className="btn btn-solid" disabled={!image} onClick={() => image && download(image)}>
                {image ? 'Save image' : 'Preparing image…'}
              </button>
            </div>
          </div>
        </>
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </main>
  )
}
