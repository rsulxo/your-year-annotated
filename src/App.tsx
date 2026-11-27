import { useEffect, useMemo, useState, type ChangeEvent, type DragEvent } from 'react'
import { Doodles } from './components/Doodles'
import { Story } from './components/Story'
import { SITE_NAME, WRAPPED_YEAR } from './lib/brand'
import { loadCache, lookupBooks } from './lib/openLibrary'
import { ExportError, parseExport } from './lib/parse'
import { personalityFor } from './lib/personality'
import { sampleLibrary } from './lib/sample'
import { booksIn, computeStats, shelfBooks } from './lib/stats'
import type { Library, Lookup } from './lib/types'

const YEAR = WRAPPED_YEAR

export default function App() {
  const [library, setLibrary] = useState<Library | null>(null)
  const [lookups, setLookups] = useState<Record<string, Lookup>>(loadCache)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)

  const stats = useMemo(() => (library ? computeStats(library, YEAR, lookups) : null), [library, lookups])
  const books = useMemo(() => (library ? shelfBooks(library, YEAR, lookups) : []), [library, lookups])
  const personality = useMemo(() => (stats ? personalityFor(stats) : null), [stats])
  const undated = library ? library.books.filter((b) => b.year === null).length : 0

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
    setProgress({ done: 0, total: 0 })
    setLibrary(next)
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
      <main className="page landing">
        <Doodles variant={1} />
        <header className="hero">
          <p className="hero-tag">Your {YEAR} in books</p>
          <h1>{SITE_NAME}</h1>
          <p className="lede">Find out what kind of reader you were this year, <mark>one tap at a time</mark>.</p>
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
          <span className="drop-icon" aria-hidden="true">📚</span>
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
          Only books you finished in {YEAR} are counted. Your file is read on this device and never uploaded; to work out genres and find a cover, book titles, authors and ISBNs are looked up on Open Library.
        </p>
      </main>
    )
  }

  if (progress) {
    const share = progress.total ? progress.done / progress.total : 0
    return (
      <main className="page loading" aria-live="polite">
        <div className="loading-books" aria-hidden="true"><i /><i /><i /><i /><i /></div>
        <h1>Shelving your books…</h1>
        <div className="loading-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share * 100)}>
          <i style={{ width: `${share * 100}%` }} />
        </div>
        <p className="small">{progress.total ? `Finding genres: ${progress.done} of ${progress.total}` : 'Just a moment'}</p>
      </main>
    )
  }

  const note = undated > 0 ? `${undated === 1 ? '1 read book has' : `${undated} read books have`} no finish date and ${undated === 1 ? "isn't" : "aren't"} counted.` : undefined

  return <Story books={books} stats={stats} personality={personality} year={YEAR} onRestart={() => setLibrary(null)} note={note} />
}
