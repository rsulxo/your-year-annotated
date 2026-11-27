import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react'
import { HASHTAG } from '../lib/brand'
import { GENRE_COLOURS, genreColourOf } from '../lib/colours'
import { findCover } from '../lib/openLibrary'
import type { Personality } from '../lib/personality'
import { canShareImages, download, renderPng, shareImage } from '../lib/share'
import { styleOf } from '../lib/typeStyle'
import type { ShelfBook, Stats } from '../lib/types'
import { ShareCard, TypeFace } from './TypeCards'
import './story.css'

const CARD_COLOURS = [
  { label: 'Lavender', colour: '#D9C8F5' },
  { label: 'Pink', colour: '#F9C6D3' },
  { label: 'Mint', colour: '#C8EBD9' },
  { label: 'Butter', colour: '#FFF1B8' },
  { label: 'Cream', colour: '#FFF8F0' },
]
/** Highlighter colour that stands out on each card background. */
const MARK: Record<string, string> = {
  'var(--lavender)': '#FFF1B8',
  'var(--butter)': '#F9C6D3',
  'var(--mint)': '#FFF1B8',
  'var(--pink)': '#FFFDF8',
  'var(--cream)': '#F9C6D3',
}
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

/** A standing book. Shows the real cover when one is found, and a printed title otherwise. */
function BookRender({ book, colour, cover, onBroken }: { book: ShelfBook; colour: string; cover: string | null; onBroken: () => void }) {
  return (
    <div className="st-book">
      <div className="st-book-cover" style={{ background: colour }}>
        <div className="st-book-plain" aria-hidden={cover ? true : undefined}>
          <b>{book.title}</b>
          <span>{book.author}</span>
        </div>
        {cover && <img src={cover} alt={`Cover of ${book.title}`} onError={onBroken} />}
      </div>
    </div>
  )
}

interface Props {
  books: ShelfBook[]
  stats: Stats
  personality: Personality
  year: number
  onRestart: () => void
  /** Shown on the first card, e.g. about undated books. */
  note?: string
}

export function Story({ books, stats, personality, year, onRestart, note }: Props) {
  const { main, habit } = personality
  const type = styleOf(main.name)
  const colourOf = genreColourOf(stats)
  const genres = useMemo(() => Object.entries(stats.genreCounts).sort((a, b) => b[1] - a[1]), [stats])

  const [step, setStep] = useState(0)
  const [guess, setGuess] = useState<number | null>(null)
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
  const days = year === today.getFullYear() ? Math.ceil((today.getTime() - new Date(year, 0, 1).getTime()) / 86_400_000) : 365
  const perDay = Math.round(stats.pages / Math.max(1, days))

  const longest = stats.longest ? books.find((b) => b.title === stats.longest?.title) : undefined
  // Look for the cover as soon as the story opens, so it is ready by the time its card appears.
  const [cover, setCover] = useState<string | null>(null)
  const longTitle = longest?.title
  const longAuthor = longest?.author
  useEffect(() => {
    if (!longTitle || !longAuthor) return
    const controller = new AbortController()
    findCover(longTitle, longAuthor, controller.signal)
      .then((url) => {
        if (controller.signal.aborted || !url) return
        new Image().src = url
        setCover(url)
      })
      .catch(() => {})
    return () => controller.abort()
  }, [longTitle, longAuthor])

  const longestShare = longest?.pages && stats.pages ? Math.round((longest.pages / stats.pages) * 100) : 0

  const maxMonth = Math.max(...stats.monthCounts, 1)
  const busiest = stats.monthCounts.indexOf(maxMonth)
  const topGenres = genres.slice(0, 8)
  const maxGenre = topGenres[0]?.[1] ?? 1
  const titles = (list: ShelfBook[]) => {
    const shown = list.slice(0, 6).map((b) => b.title).join(' · ')
    return list.length > 6 ? `${shown} · +${list.length - 6} more` : shown
  }

  const label = String(year)
  const fileName = `my-${year}-in-books.png`
  const caption = `My ${year} in books: ${plural(stats.bookCount, 'book')}, ${num(stats.pages)} pages. I'm ${main.name}. ${HASHTAG}`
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
        <p className="st-mono st-kicker">Your year in books</p>
        <h1 className="st-giant">{year}</h1>
        <p className="st-lede">{plural(stats.bookCount, 'book')} went in. Let's see what came out.</p>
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
          <p className="st-mono st-kicker">First, a guess</p>
          <h2>How many <mark>pages</mark> do you think you read?</h2>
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

  if (longest?.pages) {
    slides.push({
      bg: 'var(--mint)',
      body: (
        <div className="st-center">
          <p className="st-mono st-kicker">Your longest read</p>
          <h2>The <mark>big one</mark></h2>
          <BookRender book={longest} colour={colourOf(longest.genre)} cover={cover} onBroken={() => setCover(null)} />
          <p className="st-book-title">{longest.title}</p>
          <p className="st-sub">{longest.author}</p>
          <p className="st-chip">
            <b>{num(longest.pages)} pages</b>
            {longestShare >= 5 && stats.bookCount > 1 ? ` · ${longestShare}% of your whole year` : ''}
          </p>
        </div>
      ),
    })
  }

  if (stats.genreBasis > 0 && stats.topGenre) {
    slides.push({
      bg: 'var(--pink)',
      body: (
        <div>
          <p className="st-mono st-kicker">Your taste</p>
          <h2>
            {stats.genreCount === 1 ? <>One genre: <mark>{stats.topGenre.name}</mark></> : <>{stats.genreCount} genres, but mostly <mark>{stats.topGenre.name}</mark></>}
          </h2>
          <div className="st-bubbles" role="list">
            {topGenres.map(([g, n], i) => {
              const size = Math.round(56 + Math.sqrt(n / maxGenre) * 70)
              return (
                <div key={g} role="listitem" className="st-bubble" style={{ width: size, height: size, background: colourOf(g), animationDelay: `${i * 70}ms` }} aria-label={`${g}: ${plural(n, 'book')}`}>
                  <b>{n}</b>
                  {size >= 84 && <span>{g}</span>}
                </div>
              )
            })}
          </div>
          {stats.topAuthor && stats.topAuthor.count > 1 && (
            <div className="st-detail" data-hold>
              <span className="st-mono">Most-read author</span>
              <b className="st-author">{stats.topAuthor.name}</b>
            </div>
          )}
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
          <p className="st-mono st-kicker">Your rhythm</p>
          <h2><mark>{MONTH_NAMES[busiest]}</mark> was your month</h2>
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
          <p className="st-mono st-kicker">Your verdicts</p>
          <h2>You gave an average of <mark>{stats.avgRating.toFixed(1)} stars</mark></h2>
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
          <p className="st-mono st-kicker">The evidence</p>
          <h2>We found <mark>{clueList.length} clues</mark> about you</h2>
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
        <p className="st-mono st-kicker">And so, your reader personality is…</p>
        <button className={`st-flip${revealed ? ' st-flipped' : ''}`} onClick={() => setRevealed(true)} aria-label={revealed ? `${main.name}. ${main.line}` : 'Reveal your reader personality'}>
          <span className="st-face st-front" aria-hidden="true">
            <b>?</b>
            <i>Tap to reveal</i>
          </span>
          <span className="st-face st-back" aria-hidden="true" style={{ background: type.colour }}>
            <TypeFace personality={personality} />
          </span>
        </button>
        <div className="st-meaning-slot" aria-live="polite">
          {revealed && (
            <div className="st-meaning st-pop" data-hold>
              <p>{main.meaning}</p>
              <p><b>Why you:</b> {main.why}</p>
              {habit && <p><b>{habit.name}:</b> <span className="st-habit-meaning">{habit.meaning} </span>{habit.why}</p>}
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
          <p className="st-mono st-kicker">Read like {main.name}</p>
          <h2>{mostYou && twist ? <>Your most "you" book, and your <mark>plot twist</mark></> : mostYou ? 'Your most "you" book' : <>Your <mark>plot twist</mark></>}</h2>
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
        <h2>Your {year}, on <mark>one card</mark></h2>
        <div className="st-poster-wrap" data-hold>
          <ShareCard ref={posterRef} books={books} stats={stats} personality={personality} label={label} colour={cardColour} />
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
          <button onClick={() => { setStep(0); setGuess(null); setRevealed(false); setMonth(null); setClues(0) }}>Replay</button>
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
    <div className="st" data-texture={current % 3} style={{ background: slides[current].bg, '--mark': MARK[slides[current].bg] } as CSSProperties} onClick={onTap}>
      <div className="st-progress" aria-hidden="true">
        {slides.map((_, i) => <i key={i} className={i <= current ? 'on' : ''} />)}
      </div>
      <section className="st-slide" key={current} aria-live="polite">
        {slides[current].body}
      </section>
      <nav className="st-nav" aria-label="Story">
        <button onClick={() => go(-1)} disabled={current === 0} aria-label="Previous card">←</button>
        <span className="st-folio">page {current + 1} of {slides.length}</span>
        <button onClick={() => go(1)} disabled={current === last} aria-label="Next card">→</button>
      </nav>
    </div>
  )
}
