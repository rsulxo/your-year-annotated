import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { HASHTAG } from '../lib/brand'
import type { Personality } from '../lib/personality'
import { canShareImages, download, renderPng, shareImage } from '../lib/share'
import { styleOf, TYPE_COUNT } from '../lib/typeStyle'
import type { Period, ShelfBook, Stats } from '../lib/types'
import './story.css'

const GENRE_COLOURS = ['#F9C6D3', '#D9C8F5', '#C8EBD9', '#FFF1B8', '#F4A7BB', '#BBA4EC', '#9FDCC0', '#FFE27A', '#F7B89B']
const UNKNOWN_COLOUR = '#FFFDF8'
const CARD_COLOURS = [
  { label: 'Lavender', colour: '#D9C8F5' },
  { label: 'Pink', colour: '#F9C6D3' },
  { label: 'Mint', colour: '#C8EBD9' },
  { label: 'Butter', colour: '#FFF1B8' },
  { label: 'Cream', colour: '#FFF8F0' },
]
const MONTHS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const num = (n: number) => n.toLocaleString('en-GB')
const plural = (n: number, word: string) => `${num(n)} ${word}${n === 1 ? '' : 's'}`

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
  <span className="st-stars" role="img" aria-label={`${n} out of 5 stars`}>
    {'★'.repeat(Math.round(n))}
    <i>{'★'.repeat(5 - Math.round(n))}</i>
  </span>
)

/** Split books into shelf rows that fit the given width. */
function shelve(books: ShelfBook[], width: (b: ShelfBook) => number, max: number): ShelfBook[][] {
  const rows: ShelfBook[][] = [[]]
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

interface Props {
  books: ShelfBook[]
  stats: Stats
  personality: Personality
  period: Period
  /** Other periods the reader can switch to; shown on the first card. */
  periods: Period[]
  onPeriod: (p: Period) => void
  onRestart: () => void
  /** Shown under the period chips, e.g. about undated books. */
  note?: string
}

export function Story({ books, stats, personality, period, periods, onPeriod, onRestart, note }: Props) {
  const { main, habit } = personality
  const type = styleOf(main.name)
  const habitStyle = habit ? styleOf(habit.name) : null
  const label = period === 'all' ? 'all time' : String(period)
  const yours = period === 'all' ? 'Your reading life' : `Your ${period}`

  const genres = useMemo(() => Object.entries(stats.genreCounts).sort((a, b) => b[1] - a[1]), [stats])
  const colourOf = (genre?: string) => {
    const i = genres.findIndex(([g]) => g === genre)
    return i < 0 ? UNKNOWN_COLOUR : GENRE_COLOURS[i % GENRE_COLOURS.length]
  }

  // Big libraries get thinner, shorter spines so the shelf stays on one screen.
  const compact = books.length > 18
  const maxPages = stats.longest?.pages ?? 1
  const share = (b: ShelfBook) => (b.pages ?? stats.avgPages ?? 250) / maxPages
  const spineWidth = (b: ShelfBook) => Math.round(compact ? 9 + share(b) * 16 : 18 + share(b) * 30)
  const spineHeight = (i: number) => (compact ? 54 + ((i * 7) % 5) * 7 : 92 + ((i * 7) % 5) * 11)
  const stagger = Math.min(60, 1200 / Math.max(1, books.length))

  const [step, setStep] = useState(0)
  const [guess, setGuess] = useState<number | null>(null)
  const [picked, setPicked] = useState<ShelfBook | null>(null)
  const [bubble, setBubble] = useState<string | null>(null)
  const [month, setMonth] = useState<number | null>(null)
  const [revealed, setRevealed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const [shareable] = useState(canShareImages)
  const [cardColour, setCardColour] = useState(type.colour)
  const [clues, setClues] = useState(0)
  const [today] = useState(() => new Date())
  const posterRef = useRef<HTMLDivElement>(null)

  const options = useMemo(() => {
    const round = (n: number) => Math.max(100, Math.round(n / 100) * 100)
    return [round(stats.pages * 0.45), stats.pages, round(stats.pages * 1.7)]
  }, [stats])
  const pagesShown = useCountUp(stats.pages, guess !== null)

  let perDay = 0
  if (period !== 'all') {
    const days = period === today.getFullYear() ? Math.ceil((today.getTime() - new Date(period, 0, 1).getTime()) / 86_400_000) : 365
    perDay = Math.round(stats.pages / Math.max(1, days))
  }

  const maxMonth = Math.max(...stats.monthCounts, 1)
  const busiest = stats.monthCounts.indexOf(maxMonth)
  const topGenres = genres.slice(0, 8)
  const maxGenre = topGenres[0]?.[1] ?? 1
  const titles = (list: ShelfBook[]) => {
    const shown = list.slice(0, 6).map((b) => b.title).join(' · ')
    return list.length > 6 ? `${shown} · +${list.length - 6} more` : shown
  }

  const fileName = `my-${label.replace(' ', '-')}-in-books.png`
  const caption = `My ${label} in books: ${plural(stats.bookCount, 'book')}, ${num(stats.pages)} pages. I'm ${main.name}. ${HASHTAG}`
  const withImage = async (handle: (blob: Blob) => void | Promise<void>) => {
    if (!posterRef.current) return
    setSaving(true)
    setFailed(false)
    try {
      await document.fonts.ready
      await handle(await renderPng(posterRef.current))
    } catch {
      setFailed(true)
    } finally {
      setSaving(false)
    }
  }

  // Mini shelf on the share card: scaled so any number of books fits one row.
  const miniWidths = books.map((b) => 5 + share(b) * 16)
  const miniScale = Math.min(1, 296 / miniWidths.reduce((sum, w) => sum + w + 2, 0))

  const cardColours = CARD_COLOURS.some((c) => c.colour === type.colour) ? CARD_COLOURS : [{ label: 'Your type', colour: type.colour }, ...CARD_COLOURS]

  // Evidence for the type, shown one clue at a time before the reveal.
  const onType = (b: ShelfBook) => !!b.genre && !!main.genres?.includes(b.genre)
  const favBook = stats.favourite ? books.find((b) => b.title === stats.favourite?.title) : undefined
  const clueList: string[] = []
  if (stats.genreBasis) clueList.push(main.why)
  if (favBook?.genre) clueList.push(`Your favourite, ${favBook.title}, was ${favBook.genre}${onType(favBook) && clueList.length ? ' too' : ''}.`)
  else if (stats.topAuthor && stats.topAuthor.count > 1) clueList.push(`You went back to ${stats.topAuthor.name} ${stats.topAuthor.count} times.`)
  if (habit) clueList.push(habit.why)
  else if (stats.genreBasis) clueList.push(`You met ${plural(stats.authorCount, 'author')} across ${plural(stats.genreCount, 'genre')}.`)

  // The book that is most "you", and the one that broke the pattern.
  const byRating = (a: ShelfBook, b: ShelfBook) => (b.rating ?? 0) - (a.rating ?? 0) || (b.pages ?? 0) - (a.pages ?? 0)
  const mostYou = books.filter(onType).sort(byRating)[0]
  const twist = books
    .filter((b) => b.genre && !onType(b))
    .sort((a, b) => stats.genreCounts[a.genre as string] - stats.genreCounts[b.genre as string] || byRating(a, b))[0]

  const slides: { bg: string; body: ReactNode }[] = []

  slides.push({
    bg: 'var(--lavender)',
    body: (
      <div className="st-center">
        <div className="st-float" aria-hidden="true">
          {GENRE_COLOURS.slice(0, 5).map((c, i) => <i key={c} style={{ background: c, animationDelay: `${i * 0.4}s` }} />)}
        </div>
        <p className="st-mono">Your {period === 'all' ? 'life' : 'year'} in books</p>
        <h1 className={`st-giant${period === 'all' ? ' st-giant-text' : ''}`}>{period === 'all' ? 'All time' : period}</h1>
        <p className="st-lede">{plural(stats.bookCount, 'book')} went in. Let's see what came out.</p>
        {periods.length > 1 && (
          <div className="st-periods" role="group" aria-label="Period">
            {periods.map((p) => (
              <button key={p} className={p === period ? 'on' : ''} aria-pressed={p === period} onClick={() => onPeriod(p)}>
                {p === 'all' ? 'All time' : p}
              </button>
            ))}
          </div>
        )}
        {note && <p className="st-note">{note}</p>}
        <p className="st-hint">Tap to begin →</p>
      </div>
    ),
  })

  if (stats.pages > 0) {
    slides.push({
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
              {perDay > 0 && <p className="st-chip">about {plural(perDay, 'page')} every single day</p>}
              {stats.booksWithoutPages > 0 && <p className="st-note">{plural(stats.booksWithoutPages, 'book')} had no page count and {stats.booksWithoutPages === 1 ? "isn't" : "aren't"} included.</p>}
            </div>
          )}
        </div>
      ),
    })
  }

  slides.push({
    bg: 'var(--mint)',
    body: (
      <div>
        <p className="st-mono">{yours} shelf</p>
        <h2>{plural(stats.bookCount, 'book')}, thick and thin</h2>
        <p className="st-sub">Each spine is as wide as the book is long. Tap one.</p>
        <div className={`st-shelf${compact ? ' st-shelf-compact' : ''}`} data-hold={compact ? '' : undefined}>
          {shelve(books, spineWidth, 318).map((row, r) => (
            <div className="st-row" key={r}>
              {row.map((b) => {
                const i = books.indexOf(b)
                return (
                  <button
                    key={b.id}
                    className={`st-spine${picked?.id === b.id ? ' st-spine-on' : ''}`}
                    style={{ width: spineWidth(b), height: spineHeight(i), background: colourOf(b.genre), animationDelay: `${i * stagger}ms` }}
                    aria-label={`${b.title} by ${b.author}`}
                    aria-pressed={picked?.id === b.id}
                    onClick={() => setPicked(b)}
                  >
                    {!compact && spineWidth(b) >= 22 && <span aria-hidden="true">{b.title}</span>}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
        <div className="st-detail" data-hold aria-live="polite">
          {picked ? (
            <>
              <b>{picked.title}</b>
              <span>{picked.author}</span>
              <span className="st-mono">
                {[picked.pages && `${num(picked.pages)} pages`, picked.genre].filter(Boolean).join(' · ')}
                {picked.rating ? <> · <Stars n={picked.rating} /></> : null}
              </span>
            </>
          ) : stats.longest ? (
            <span>Longest: <b>{stats.longest.title}</b> at {num(stats.longest.pages ?? 0)} pages</span>
          ) : (
            <span>Tap a book to see what it was.</span>
          )}
        </div>
      </div>
    ),
  })

  if (stats.genreBasis > 0 && stats.topGenre) {
    slides.push({
      bg: 'var(--pink)',
      body: (
        <div>
          <p className="st-mono">Your taste</p>
          <h2>{stats.genreCount === 1 ? `One genre: ${stats.topGenre.name}` : `${stats.genreCount} genres, but mostly ${stats.topGenre.name}`}</h2>
          <div className="st-bubbles">
            {topGenres.map(([g, n], i) => {
              const size = Math.round(58 + Math.sqrt(n / maxGenre) * 82)
              return (
                <button
                  key={g}
                  className={`st-bubble${bubble === g ? ' st-bubble-on' : ''}`}
                  style={{ width: size, height: size, background: colourOf(g), animationDelay: `${i * 70}ms` }}
                  aria-label={`${g}: ${plural(n, 'book')}`}
                  aria-pressed={bubble === g}
                  onClick={() => setBubble(g)}
                >
                  <b>{n}</b>
                  {size >= 84 && <span>{g}</span>}
                </button>
              )
            })}
          </div>
          <div className="st-detail" data-hold aria-live="polite">
            {bubble ? (
              <>
                <b>{bubble}</b>
                <span>{titles(books.filter((b) => b.genre === bubble))}</span>
              </>
            ) : (
              <span>
                {stats.topAuthor && stats.topAuthor.count > 1 ? <>Most-read author: <b>{stats.topAuthor.name}</b> ×{stats.topAuthor.count} · </> : null}
                {plural(stats.authorCount, 'author')} in all
              </span>
            )}
          </div>
          {stats.genreBasis < stats.bookCount && <p className="st-note">Genres found for {stats.genreBasis} of {stats.bookCount} books.</p>}
        </div>
      ),
    })
  }

  if (stats.monthCounts.length > 1) {
    slides.push({
      bg: 'var(--lavender)',
      body: (
        <div>
          <p className="st-mono">Your rhythm</p>
          <h2>{MONTH_NAMES[busiest]} was your month</h2>
          <p className="st-sub">Tap a bar to see what you finished.</p>
          <div className="st-bars" style={{ gridTemplateColumns: `repeat(${stats.monthCounts.length}, 1fr)` }}>
            {stats.monthCounts.map((n, m) => (
              <button
                key={m}
                className={`st-bar${m === busiest ? ' st-bar-top' : ''}${month === m ? ' st-bar-on' : ''}`}
                aria-label={`${MONTH_NAMES[m]}: ${plural(n, 'book')}`}
                aria-pressed={month === m}
                onClick={() => setMonth(m)}
              >
                <b>{n || ''}</b>
                <i style={{ height: 6 + (n / maxMonth) * 130, animationDelay: `${m * 50}ms` }} />
                <span>{MONTHS[m]}</span>
              </button>
            ))}
          </div>
          <div className="st-detail" data-hold aria-live="polite">
            {month !== null ? (
              <>
                <b>{MONTH_NAMES[month]}</b>
                <span>{titles(books.filter((b) => b.month === month + 1)) || 'Nothing finished. Everyone needs a month off.'}</span>
              </>
            ) : stats.droughtDays ? (
              <span>Longest drought: <b>{stats.droughtDays} days</b> without finishing a book</span>
            ) : (
              <span>No long gaps. You kept the pages turning.</span>
            )}
          </div>
        </div>
      ),
    })
  }

  if (stats.favourite) {
    slides.push({
      bg: 'var(--butter)',
      body: (
        <div>
          <p className="st-mono">Your verdicts</p>
          <h2>You gave an average of {stats.avgRating.toFixed(1)} stars</h2>
          <div className="st-verdict st-verdict-fav">
            <p className="st-mono">Favourite</p>
            <b>{stats.favourite.title}</b>
            <Stars n={stats.favourite.rating} />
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
    })
  }

  if (clueList.length >= 2) {
    slides.push({
      bg: 'var(--pink)',
      body: (
        <div>
          <p className="st-mono">The evidence</p>
          <h2>We found {clueList.length} clues about you</h2>
          <ol className="st-clues" aria-live="polite">
            {clueList.map((clue, i) => (
              <li key={i} className={i < clues ? 'st-clue st-clue-open' : 'st-clue'}>
                <b>Clue {i + 1}</b>
                <span>{i < clues ? clue : '· · ·'}</span>
              </li>
            ))}
          </ol>
          {clues < clueList.length ? (
            <button className="st-btn st-btn-wide" onClick={() => setClues(clues + 1)}>{clues === 0 ? 'Show the first clue' : 'Next clue'}</button>
          ) : (
            <p className="st-hint st-hint-left">Which makes you… →</p>
          )}
        </div>
      ),
    })
  }

  slides.push({
    bg: 'var(--mint)',
    body: (
      <div className="st-center">
        <p className="st-mono">And so, your reader personality is…</p>
        <button className={`st-flip${revealed ? ' st-flipped' : ''}`} onClick={() => setRevealed(true)} aria-label={revealed ? `${main.name}. ${main.line}` : 'Reveal your reader personality'}>
          <span className="st-face st-front" aria-hidden="true">
            <b>?</b>
            <i>Tap to reveal</i>
          </span>
          <span className="st-face st-back" aria-hidden="true" style={{ background: type.colour }}>
            <i className="st-emblem">{type.emblem}</i>
            <i className="st-mono">Reader type {type.number} of {TYPE_COUNT}</i>
            <b>{main.name}</b>
            {habit && <i className="st-badge">{habitStyle?.emblem} &amp; {habit.name}</i>}
            <em>{main.line}</em>
          </span>
        </button>
        <div className="st-meaning-slot" aria-live="polite">
          {revealed && (
            <div className="st-meaning st-pop" data-hold>
              <p>{main.meaning}</p>
              <p><b>Why you:</b> {main.why}</p>
              {habit && <p><b>{habit.name}:</b> {habit.meaning} {habit.why}</p>}
            </div>
          )}
        </div>
      </div>
    ),
  })

  if (mostYou || twist) {
    slides.push({
      bg: 'var(--lavender)',
      body: (
        <div>
          <p className="st-mono">Read like {main.name}</p>
          <h2>{mostYou && twist ? 'Your most "you" book, and your plot twist' : mostYou ? 'Your most "you" book' : 'Your plot twist'}</h2>
          {mostYou && (
            <div className="st-verdict st-verdict-fav" style={{ background: type.colour }}>
              <p className="st-mono">{type.emblem} Peak {main.name.replace(/^The /, '')}</p>
              <b>{mostYou.title}</b>
              <span>{mostYou.author} · {mostYou.genre}</span>
              {mostYou.rating ? <Stars n={mostYou.rating} /> : null}
            </div>
          )}
          {twist && (
            <div className="st-verdict st-verdict-low">
              <p className="st-mono">🌀 Out of character</p>
              <b>{twist.title}</b>
              <span>
                {twist.author} · {twist.genre}
                {stats.genreCounts[twist.genre as string] === 1 ? ', your only one' : `, one of just ${stats.genreCounts[twist.genre as string]}`}
              </span>
              {twist.rating ? <Stars n={twist.rating} /> : null}
            </div>
          )}
        </div>
      ),
    })
  }

  slides.push({
    bg: 'var(--cream)',
    body: (
      <div className="st-center">
        <h2>{yours}, on one card</h2>
        <div className="st-poster-wrap" data-hold>
          <div className="st-poster" ref={posterRef} style={{ backgroundColor: cardColour }}>
            <div className="st-poster-frame" aria-hidden="true" />
            <div className="st-poster-emblem">{type.emblem}</div>
            <p className="st-mono">My {label} in books · type {type.number}/{TYPE_COUNT}</p>
            <div className="st-poster-name">{main.name}</div>
            {habit && <div className="st-badge">{habitStyle?.emblem} &amp; {habit.name}</div>}
            <div className="st-tiles">
              <div style={{ background: '#F9C6D3' }}><b>{num(stats.bookCount)}</b><span>books</span></div>
              <div style={{ background: '#FFF1B8' }}><b>{num(stats.pages)}</b><span>pages</span></div>
              <div style={{ background: '#C8EBD9' }}><b>{num(stats.authorCount)}</b><span>authors</span></div>
              <div style={{ background: '#D9C8F5' }}><b>{stats.genreBasis ? stats.genreCount : '—'}</b><span>genres</span></div>
            </div>
            <div className={`st-row st-row-mini${miniScale < 0.6 ? ' st-row-dense' : ''}`}>
              {books.map((b, i) => (
                <i key={b.id} style={{ width: Math.max(1.5, miniWidths[i] * miniScale), height: 44 + ((i * 7) % 5) * 6, background: colourOf(b.genre) }} />
              ))}
            </div>
            <dl>
              {stats.topGenre && <div><dt>Top genre</dt><dd>{stats.topGenre.name}</dd></div>}
              {stats.topAuthor && <div><dt>Top author</dt><dd>{stats.topAuthor.name}</dd></div>}
              {stats.favourite && <div><dt>Favourite</dt><dd>{stats.favourite.title}</dd></div>}
              {stats.longest && <div><dt>Longest</dt><dd>{stats.longest.title}</dd></div>}
            </dl>
            <div className="st-poster-tag">{HASHTAG}</div>
          </div>
        </div>
        <div className="st-swatches" role="group" aria-label="Card colour">
          {cardColours.map((c) => (
            <button
              key={c.label}
              className={c.colour === cardColour ? 'on' : ''}
              style={{ backgroundColor: c.colour }}
              aria-label={c.label}
              aria-pressed={c.colour === cardColour}
              title={c.label}
              onClick={() => setCardColour(c.colour)}
            />
          ))}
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
        </div>
        {failed && <p className="st-note" role="alert">The image could not be created in this browser.</p>}
        <div className="st-links">
          <button onClick={() => { setStep(0); setGuess(null); setRevealed(false); setPicked(null); setBubble(null); setMonth(null); setClues(0) }}>Replay</button>
          <button onClick={onRestart}>Try another file</button>
        </div>
      </div>
    ),
  })

  const last = slides.length - 1
  const current = Math.min(step, last)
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
    <div className="st" style={{ background: slides[current].bg }} onClick={onTap}>
      <div className="st-progress" aria-hidden="true">
        {slides.map((_, i) => <i key={i} className={i <= current ? 'on' : ''} />)}
      </div>
      <section className="st-slide" key={current} aria-live="polite">
        {slides[current].body}
      </section>
      <nav className="st-nav" aria-label="Story">
        <button onClick={() => go(-1)} disabled={current === 0} aria-label="Previous card">←</button>
        <span className="st-mono">{current + 1} / {slides.length}</span>
        <button onClick={() => go(1)} disabled={current === last} aria-label="Next card">→</button>
      </nav>
    </div>
  )
}
