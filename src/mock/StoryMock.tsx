import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { personalityFor } from '../lib/personality'
import { sampleLibrary } from '../lib/sample'
import { canShareImages, download, renderPng, shareImage } from '../lib/share'
import { computeStats } from '../lib/stats'
import type { Book } from '../lib/types'
import './story.css'

/**
 * Prototype of a tap-through "story" format, running on the sample library.
 * Same numbers as the receipt, one idea per card, each with something to tap.
 */

const GENRE_COLOURS = ['#F9C6D3', '#D9C8F5', '#C8EBD9', '#FFF1B8', '#F4A7BB', '#BBA4EC', '#9FDCC0', '#FFE27A', '#F7B89B']
const MONTHS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const num = (n: number) => n.toLocaleString('en-GB')

function useCountUp(target: number, run: boolean, ms = 1400) {
  const [value, setValue] = useState(0)
  useEffect(() => {
    if (!run) return
    const start = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms)
      setValue(Math.round(target * (1 - Math.pow(1 - t, 3))))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, run, ms])
  return run ? value : 0
}

const Stars = ({ n }: { n: number }) => (
  <span className="st-stars" aria-label={`${n} out of 5`}>
    {'★'.repeat(Math.round(n))}
    <i>{'★'.repeat(5 - Math.round(n))}</i>
  </span>
)

/** Split books into shelf rows that fit the given width. */
function shelve(books: Book[], width: (b: Book) => number, max: number): Book[][] {
  const rows: Book[][] = [[]]
  let used = 0
  for (const b of books) {
    const w = width(b) + 3
    if (used + w > max && rows[rows.length - 1].length) {
      rows.push([])
      used = 0
    }
    rows[rows.length - 1].push(b)
    used += w
  }
  return rows
}

export default function StoryMock() {
  const year = sampleLibrary.books[0].year as number
  const books = sampleLibrary.books
  const stats = useMemo(() => computeStats(sampleLibrary, year, {}), [year])
  const { main, habit } = useMemo(() => personalityFor(stats), [stats])

  const genres = useMemo(() => Object.entries(stats.genreCounts).sort((a, b) => b[1] - a[1]), [stats])
  const colourOf = (genre?: string) => GENRE_COLOURS[Math.max(0, genres.findIndex(([g]) => g === genre)) % GENRE_COLOURS.length]
  const maxPages = stats.longest?.pages ?? 1
  const spineWidth = (b: Book) => 14 + Math.round(((b.pages ?? 200) / maxPages) * 34)
  const spineHeight = (i: number) => 92 + ((i * 7) % 5) * 11

  const [step, setStep] = useState(0)
  const [guess, setGuess] = useState<number | null>(null)
  const [picked, setPicked] = useState<Book | null>(null)
  const [bubble, setBubble] = useState<string | null>(null)
  const [month, setMonth] = useState<number | null>(null)
  const [revealed, setRevealed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [shareable] = useState(canShareImages)
  const posterRef = useRef<HTMLDivElement>(null)

  const options = useMemo(() => {
    const round = (n: number) => Math.round(n / 100) * 100
    return [round(stats.pages * 0.45), stats.pages, round(stats.pages * 1.7)]
  }, [stats])
  const pagesShown = useCountUp(stats.pages, guess !== null)
  const perDay = Math.round(stats.pages / 365)
  const monthBooks = (m: number) => books.filter((b) => b.month === m + 1)
  const maxMonth = Math.max(...stats.monthCounts, 1)
  const busiest = stats.monthCounts.indexOf(maxMonth)

  const fileName = `my-${year}-in-books.png`
  const caption = `My ${year} in books: ${stats.bookCount} books, ${num(stats.pages)} pages. I'm ${main.name}.`
  const withImage = async (use: (blob: Blob) => void | Promise<void>) => {
    if (!posterRef.current) return
    setSaving(true)
    try {
      await use(await renderPng(posterRef.current))
    } finally {
      setSaving(false)
    }
  }

  const slides: { bg: string; body: ReactNode }[] = [
    {
      bg: 'var(--lavender)',
      body: (
        <div className="st-center">
          <div className="st-float" aria-hidden="true">
            {GENRE_COLOURS.slice(0, 5).map((c, i) => <i key={c} style={{ background: c, animationDelay: `${i * 0.4}s` }} />)}
          </div>
          <p className="st-mono">Your year in books</p>
          <h1 className="st-giant">{year}</h1>
          <p className="st-lede">{stats.bookCount} books went in. Let's see what came out.</p>
          <p className="st-hint">Tap to begin →</p>
        </div>
      ),
    },
    {
      bg: 'var(--butter)',
      body: (
        <div className="st-center">
          <p className="st-mono">First, a guess</p>
          <h2>How many pages do you think you read?</h2>
          {guess === null ? (
            <div className="st-options">
              {options.map((o) => <button key={o} onClick={() => setGuess(o)}>{num(o)}</button>)}
            </div>
          ) : (
            <div className="st-pop">
              <div className="st-giant st-tabular">{num(pagesShown)}</div>
              <p className="st-lede">
                {guess === stats.pages ? 'Spot on. You know yourself.' : guess < stats.pages ? 'More than you thought!' : 'Not quite that many, but still.'}
              </p>
              <p className="st-chip">about {perDay} pages every single day</p>
            </div>
          )}
        </div>
      ),
    },
    {
      bg: 'var(--mint)',
      body: (
        <div>
          <p className="st-mono">Your {year} shelf</p>
          <h2>{stats.bookCount} books, thick and thin</h2>
          <p className="st-sub">Each spine is as wide as the book is long. Tap one.</p>
          <div className="st-shelf">
            {shelve(books, spineWidth, 300).map((row, r) => (
              <div className="st-row" key={r}>
                {row.map((b) => {
                  const i = books.indexOf(b)
                  return (
                    <button
                      key={b.id}
                      className={`st-spine${picked?.id === b.id ? ' st-spine-on' : ''}`}
                      style={{ width: spineWidth(b), height: spineHeight(i), background: colourOf(b.presetGenre), animationDelay: `${i * 60}ms` }}
                      aria-label={b.title}
                      onClick={() => setPicked(b)}
                    >
                      {spineWidth(b) >= 22 && <span>{b.title}</span>}
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
          <div className="st-detail" data-hold>
            {picked ? (
              <>
                <b>{picked.title}</b>
                <span>{picked.author}</span>
                <span className="st-mono">{num(picked.pages ?? 0)} pages · {picked.presetGenre} · <Stars n={picked.rating ?? 0} /></span>
              </>
            ) : (
              <span>Longest: <b>{stats.longest?.title}</b> at {num(stats.longest?.pages ?? 0)} pages</span>
            )}
          </div>
        </div>
      ),
    },
    {
      bg: 'var(--pink)',
      body: (
        <div>
          <p className="st-mono">Your taste</p>
          <h2>{stats.genreCount} genres, but mostly {stats.topGenre?.name}</h2>
          <div className="st-bubbles">
            {genres.map(([g, n], i) => (
              <button
                key={g}
                className={`st-bubble${bubble === g ? ' st-bubble-on' : ''}`}
                style={{ width: 58 + n * 15, height: 58 + n * 15, background: colourOf(g), animationDelay: `${i * 70}ms` }}
                onClick={() => setBubble(g)}
              >
                <b>{n}</b>
                {n > 1 && <span>{g}</span>}
              </button>
            ))}
          </div>
          <div className="st-detail" data-hold>
            {bubble ? (
              <>
                <b>{bubble}</b>
                <span>{books.filter((b) => b.presetGenre === bubble).map((b) => b.title).join(' · ')}</span>
              </>
            ) : (
              <span>Most-read author: <b>{stats.topAuthor?.name}</b> ×{stats.topAuthor?.count} · {stats.authorCount} authors in all</span>
            )}
          </div>
        </div>
      ),
    },
    {
      bg: 'var(--lavender)',
      body: (
        <div>
          <p className="st-mono">Your rhythm</p>
          <h2>{MONTH_NAMES[busiest]} was your month</h2>
          <p className="st-sub">Tap a bar to see what you finished.</p>
          <div className="st-bars">
            {stats.monthCounts.map((n, m) => (
              <button key={m} className={`st-bar${m === busiest ? ' st-bar-top' : ''}${month === m ? ' st-bar-on' : ''}`} onClick={() => setMonth(m)} aria-label={`${MONTH_NAMES[m]}: ${n} books`}>
                <b>{n || ''}</b>
                <i style={{ height: 6 + (n / maxMonth) * 130, animationDelay: `${m * 50}ms` }} />
                <span>{MONTHS[m]}</span>
              </button>
            ))}
          </div>
          <div className="st-detail" data-hold>
            {month !== null ? (
              <>
                <b>{MONTH_NAMES[month]}</b>
                <span>{monthBooks(month).map((b) => b.title).join(' · ') || 'Nothing finished. Everyone needs a month off.'}</span>
              </>
            ) : (
              <span>Longest drought: <b>{stats.droughtDays} days</b> without finishing a book</span>
            )}
          </div>
        </div>
      ),
    },
    {
      bg: 'var(--butter)',
      body: (
        <div>
          <p className="st-mono">Your verdicts</p>
          <h2>You gave an average of {stats.avgRating.toFixed(1)} stars</h2>
          <div className="st-verdict st-verdict-fav">
            <p className="st-mono">Favourite of the year</p>
            <b>{stats.favourite?.title}</b>
            <Stars n={stats.favourite?.rating ?? 0} />
          </div>
          {stats.finishedAnyway && (
            <div className="st-verdict st-verdict-low">
              <p className="st-mono">Finished it anyway</p>
              <b>{stats.finishedAnyway.title}</b>
              <Stars n={stats.finishedAnyway.rating} />
            </div>
          )}
        </div>
      ),
    },
    {
      bg: 'var(--mint)',
      body: (
        <div className="st-center">
          <p className="st-mono">And so, your reader personality is…</p>
          <button className={`st-flip${revealed ? ' st-flipped' : ''}`} onClick={() => setRevealed(true)} aria-label="Reveal your reader personality">
            <span className="st-face st-front">
              <b>?</b>
              <i>Tap to reveal</i>
            </span>
            <span className="st-face st-back">
              <i className="st-mono">Reader personality</i>
              <b>{main.name}</b>
              {habit && <i className="st-badge">&amp; {habit.name}</i>}
              <em>{main.line}</em>
            </span>
          </button>
          {revealed && (
            <div className="st-meaning st-pop" data-hold>
              <p>{main.meaning}</p>
              <p><b>Why you:</b> {main.why}</p>
              {habit && <p><b>{habit.name}:</b> {habit.why}</p>}
            </div>
          )}
        </div>
      ),
    },
    {
      bg: 'var(--cream)',
      body: (
        <div className="st-center">
          <h2>Your {year}, on one card</h2>
          <div className="st-poster-wrap" data-hold>
            <div className="st-poster" ref={posterRef}>
              <p className="st-mono">My {year} in books</p>
              <div className="st-poster-name">{main.name}</div>
              {habit && <div className="st-badge">&amp; {habit.name}</div>}
              <div className="st-tiles">
                <div style={{ background: '#F9C6D3' }}><b>{stats.bookCount}</b><span>books</span></div>
                <div style={{ background: '#FFF1B8' }}><b>{num(stats.pages)}</b><span>pages</span></div>
                <div style={{ background: '#C8EBD9' }}><b>{stats.authorCount}</b><span>authors</span></div>
                <div style={{ background: '#D9C8F5' }}><b>{stats.genreCount}</b><span>genres</span></div>
              </div>
              <div className="st-row st-row-mini">
                {books.map((b, i) => (
                  <i key={b.id} style={{ width: 5 + Math.round(((b.pages ?? 200) / maxPages) * 16), height: 44 + ((i * 7) % 5) * 6, background: colourOf(b.presetGenre) }} />
                ))}
              </div>
              <dl>
                <div><dt>Top genre</dt><dd>{stats.topGenre?.name}</dd></div>
                <div><dt>Top author</dt><dd>{stats.topAuthor?.name}</dd></div>
                <div><dt>Favourite</dt><dd>{stats.favourite?.title}</dd></div>
                <div><dt>Longest</dt><dd>{stats.longest?.title}</dd></div>
              </dl>
            </div>
          </div>
          <div className="st-actions">
            {shareable && (
              <button className="st-btn st-btn-solid" disabled={saving} onClick={() => withImage((blob) => shareImage(blob, fileName, caption))}>
                {saving ? 'Preparing…' : 'Share'}
              </button>
            )}
            <button className={`st-btn${shareable ? '' : ' st-btn-solid'}`} disabled={saving} onClick={() => withImage((blob) => download(blob, fileName))}>
              {saving && !shareable ? 'Preparing…' : 'Download'}
            </button>
            <button className="st-btn" onClick={() => { setStep(0); setGuess(null); setRevealed(false); setPicked(null); setBubble(null); setMonth(null) }}>Replay</button>
          </div>
        </div>
      ),
    },
  ]

  const last = slides.length - 1
  const go = (d: number) => setStep((s) => Math.max(0, Math.min(last, s + d)))

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setStep((s) => Math.min(last, s + 1))
      if (e.key === 'ArrowLeft') setStep((s) => Math.max(0, s - 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [last])

  // Tap the right side to go on, the left edge to go back; taps on controls are left alone.
  const onTap = (e: MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, a, [data-hold]')) return
    const box = e.currentTarget.getBoundingClientRect()
    go(e.clientX - box.left < box.width * 0.28 ? -1 : 1)
  }

  return (
    <div className="st" style={{ background: slides[step].bg }} onClick={onTap}>
      <div className="st-progress" aria-hidden="true">
        {slides.map((_, i) => <i key={i} className={i <= step ? 'on' : ''} />)}
      </div>
      <section className="st-slide" key={step} aria-live="polite">
        {slides[step].body}
      </section>
      <nav className="st-nav">
        <button onClick={() => go(-1)} disabled={step === 0} aria-label="Back">←</button>
        <span className="st-mono">{step + 1} / {slides.length}</span>
        <button onClick={() => go(1)} disabled={step === last} aria-label="Next">→</button>
      </nav>
    </div>
  )
}
