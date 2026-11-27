import { useEffect, useMemo, useState, type ChangeEvent, type DragEvent, type ReactNode } from 'react'
import { Footer } from './components/Footer'
import { Annotated } from './components/Annotated'
import { countEvent } from './lib/analytics'
import { GOATCOUNTER_CODE, SITE_NAME, WRAPPED_YEAR } from './lib/brand'
import { loadCache, lookupBooks } from './lib/openLibrary'
import { ExportError, parseExport } from './lib/parse'
import { personalityFor } from './lib/personality'
import { sampleLibrary } from './lib/sample'
import { booksIn, computeStats, shelfBooks } from './lib/stats'
import type { Library, Lookup } from './lib/types'

const YEAR = WRAPPED_YEAR

type Source = 'goodreads' | 'storygraph'

/** Plain steps for someone who has never exported their reading list before. */
/** A link out to Goodreads or StoryGraph; opens in a new tab so the page here is kept. */
const out = (href: string, text: string) => (
  <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`${text} (opens in a new tab)`}>{text}</a>
)

const GOODREADS_EXPORT = 'https://www.goodreads.com/review/import'

/**
 * Goodreads tells phones to open every goodreads.com link in its app, and the app has no export page.
 * Two ways round that, since a website cannot simply switch it off:
 *
 * - iPhone: the handover to the app only happens when a link to goodreads.com is tapped directly. So the
 *   button points at an address on this site, which Netlify redirects (see netlify.toml); a redirect
 *   stays in the browser.
 * - Android Chrome: the link is sent as an "intent" addressed to Chrome itself, so the app is never asked.
 *   If that fails, Chrome falls back to the ordinary address.
 */
function chromeIntent(url: string): string | null {
  const ua = navigator.userAgent
  if (!/Android/.test(ua) || !/Chrome\/\d/.test(ua) || /SamsungBrowser|EdgA|OPR\/|Firefox|; wv\)/.test(ua)) return null
  const { host, pathname } = new URL(url)
  return `intent://${host}${pathname}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(url)};end`
}

function ExportButton() {
  const text = 'Open the Goodreads export page'
  return (
    <a
      className="go"
      href={import.meta.env.PROD ? 'go/goodreads-export' : GOODREADS_EXPORT}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${text} (opens in a new tab)`}
      onClick={(e) => {
        const intent = chromeIntent(GOODREADS_EXPORT)
        if (!intent) return
        e.preventDefault()
        window.location.href = intent
      }}
    >
      {text}
    </a>
  )
}

const STEPS: Record<Source, { intro: string; steps: ReactNode[]; tip: string }> = {
  goodreads: {
    intro: 'Goodreads keeps a list of everything you have read. It will hand you a copy as a small file, and that file is all we need.',
    steps: [
      'Open goodreads.com in a web browser and sign in. This has to be the website; the Goodreads app has no export button.',
      <>Choose My Books at the top. In the left-hand column, under Tools, choose Import and export. If you are already signed in, this takes you straight there: <ExportButton /><small className="go-note">(If it opens the Goodreads app instead, come back, press and hold the button, and choose “Open in new tab”.)</small></>,
      'Press Export Library and give it a minute. A dated link appears on the same page; press it to download the file.',
      'Come back here, tap the yellow box above and pick that file. It is called goodreads_library_export.csv and is usually in your Downloads folder.',
    ],
    tip: 'On a phone? It works in your phone’s browser too. If you cannot see My Books, ask the browser for the desktop site.',
  },
  storygraph: {
    intro: 'StoryGraph will give you a copy of your reading list as a small file, and that file is all we need.',
    steps: [
      <>Open {out('https://app.thestorygraph.com', 'app.thestorygraph.com')} and sign in.</>,
      'Open the menu by your profile picture and choose Manage Account. Near the bottom of that page, find the option to export your StoryGraph library.',
      'Ask for the export and give it a few minutes. When it is ready, download the file. StoryGraph may also email you a link to it.',
      'Come back here, tap the yellow box above and pick that file. It ends in .csv and is usually in your Downloads folder.',
    ],
    tip: 'StoryGraph moves its menus about now and then. If you cannot find the option, search its help pages for “export library”.',
  },
}

export default function App() {
  const [library, setLibrary] = useState<Library | null>(null)
  const [lookups, setLookups] = useState<Record<string, Lookup>>(loadCache)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)
  const [source, setSource] = useState<Source>('goodreads')

  const stats = useMemo(() => (library ? computeStats(library, YEAR, lookups) : null), [library, lookups])
  const books = useMemo(() => (library ? shelfBooks(library, YEAR, lookups) : []), [library, lookups])
  const personality = useMemo(() => (stats ? personalityFor(stats) : null), [stats])

  // Fetch genres for this year's books.
  useEffect(() => {
    if (!library) return
    const controller = new AbortController()
    lookupBooks(booksIn(library.books, YEAR), (done, total) => setProgress({ done, total }), controller.signal).then((cache) => {
      if (controller.signal.aborted) return
      setLookups({ ...cache })
      setProgress(null)
    })
    return () => controller.abort()
  }, [library])

  const open = (next: Library) => {
    if (!booksIn(next.books, YEAR).length) {
      const missing = next.books.filter((b) => b.year === null).length
      setError(
        `No books finished in ${YEAR} were found in this file.` +
          (missing ? ` ${missing} read ${missing === 1 ? 'book has' : 'books have'} no finish date; add the date on Goodreads or StoryGraph and export again.` : ''),
      )
      return
    }
    setError('')
    countEvent(next.source === 'sample' ? 'sample-viewed' : 'page-made')
    setProgress({ done: 0, total: 0 })
    setLibrary(next)
  }

  const readFile = async (file: File | undefined) => {
    if (!file) return
    try {
      open(parseExport(await file.text()))
    } catch (err) {
      setError(err instanceof ExportError ? err.message : 'That file could not be read. Check it is the .csv file from Goodreads or StoryGraph.')
    }
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    readFile(e.dataTransfer.files[0])
  }

  if (!library || !stats || !personality) {
    const guide = STEPS[source]
    return (
      <main className="page">
        <header className="hero">
          <div className="hero-leaf" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /><b /><b /><b /></div>
          <p className="hero-tag">A page about your {YEAR} in books</p>
          <h1>{SITE_NAME}</h1>
          <p className="lede">Hand over your reading list and we’ll write your year up as a page from a novel, then mark it up: highlights, notes in the margin, and the kind of reader you turned out to be.</p>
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
          <span className="drop-title">Choose your reading list</span>
          <span className="drop-sub">Tap here and pick your Goodreads or StoryGraph file</span>
        </label>
        {error && <p className="error" role="alert">{error}</p>}

        <p className="lock">Your data never leaves your browser <span aria-hidden="true">🔒</span></p>

        <section className="panel howto" aria-labelledby="howto-title">
          <h2 id="howto-title">Never done this before?</h2>
          <p>It takes about two minutes. First, tell us where you keep track of your books.</p>
          <div className="tabs" role="group" aria-label="Where you track your books">
            <button aria-pressed={source === 'goodreads'} onClick={() => setSource('goodreads')}>Goodreads</button>
            <button aria-pressed={source === 'storygraph'} onClick={() => setSource('storygraph')}>StoryGraph</button>
          </div>
          <div aria-live="polite">
          <p>{guide.intro}</p>
          <ol>
            {guide.steps.map((step, i) => <li key={i}><span>{step}</span></li>)}
          </ol>
          <p className="tip">{guide.tip}</p>
          </div>
        </section>

        <button className="link" onClick={() => open(sampleLibrary)}>No file yet? See a sample page</button>

        <p className="small">
          Only books you finished in {YEAR} are counted. Your file is read on this device and never uploaded; to work out genres, book titles, authors and ISBNs are looked up on Open Library.{GOATCOUNTER_CODE && ' Visits are counted anonymously, with no cookies.'}
        </p>
        <Footer />
      </main>
    )
  }

  if (progress) {
    const share = progress.total ? progress.done / progress.total : 0
    return (
      <main className="page loading" aria-live="polite">
        <div className="shuffle" aria-hidden="true"><i /><i /><i /></div>
        <h1>Sorting your pages…</h1>
        <div className="loading-bar" role="progressbar" aria-label="Books looked up" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share * 100)}>
          <i style={{ width: `${share * 100}%` }} />
        </div>
        <p className="small">{progress.total ? `Consulting the shelves: ${progress.done} of ${progress.total} books` : 'Just a moment'}</p>
      </main>
    )
  }

  return <Annotated books={books} stats={stats} personality={personality} year={YEAR} onRestart={() => setLibrary(null)} />
}
