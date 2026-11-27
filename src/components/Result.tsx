import { useEffect, useRef, useState, type ReactNode } from 'react'
import { HASHTAG } from '../lib/brand'
import { findCover } from '../lib/openLibrary'
import type { Personality } from '../lib/personality'
import { canShareImages, download, renderPng, shareImage } from '../lib/share'
import { styleOf } from '../lib/typeStyle'
import type { ShelfBook, Stats } from '../lib/types'
import { Cover } from './Cover'
import './result.css'

const COLOURS = [
  { label: 'Lavender', colour: '#D9C8F5' },
  { label: 'Pink', colour: '#F9C6D3' },
  { label: 'Mint', colour: '#C8EBD9' },
  { label: 'Butter', colour: '#FFF1B8' },
  { label: 'Cream', colour: '#FFF8F0' },
]
const num = (n: number) => n.toLocaleString('en-GB')
const plural = (n: number, word: string) => `${num(n)} ${word}${n === 1 ? '' : 's'}`

const Stars = ({ n }: { n: number }) => (
  <span className="stars" role="img" aria-label={`${n} out of 5 stars`}>
    {'★'.repeat(Math.round(n))}
    <i>{'★'.repeat(5 - Math.round(n))}</i>
  </span>
)

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="record-row">
    <dt>{label}</dt>
    <dd>{children}</dd>
  </div>
)

interface Props {
  books: ShelfBook[]
  stats: Stats
  personality: Personality
  year: number
  onRestart: () => void
  /** e.g. how many read books had no finish date. */
  note?: string
}

/** One page: a wrapped book that opens to the reader's cover, with the detail underneath. */
export function Result({ books, stats, personality, year, onRestart, note }: Props) {
  const { main, habit } = personality
  const type = styleOf(main.name)

  const [opened, setOpened] = useState(false)
  const [name, setName] = useState('')
  const [colour, setColour] = useState(type.colour)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const [shareable] = useState(canShareImages)
  const coverRef = useRef<HTMLDivElement>(null)

  const colours = COLOURS.some((c) => c.colour === type.colour) ? COLOURS : [{ label: 'Your type', colour: type.colour }, ...COLOURS]

  const longest = stats.longest ? books.find((b) => b.title === stats.longest?.title) : undefined
  const longestShare = longest?.pages && stats.pages ? Math.round((longest.pages / stats.pages) * 100) : 0

  // Look for the longest book's jacket straight away, so it is ready once the page is opened.
  const [jacket, setJacket] = useState<string | null>(null)
  const longTitle = longest?.title
  const longAuthor = longest?.author
  useEffect(() => {
    if (!longTitle || !longAuthor) return
    const controller = new AbortController()
    findCover(longTitle, longAuthor, controller.signal)
      .then((url) => {
        if (!controller.signal.aborted && url) setJacket(url)
      })
      .catch(() => {})
    return () => controller.abort()
  }, [longTitle, longAuthor])

  // The book that is most "you", and the one that broke the pattern.
  const onType = (b: ShelfBook) => !!b.genre && !!main.genres?.includes(b.genre)
  const byRating = (a: ShelfBook, b: ShelfBook) => (b.rating ?? 0) - (a.rating ?? 0) || (b.pages ?? 0) - (a.pages ?? 0)
  const mostYou = books.filter(onType).sort(byRating)[0]
  const twist = books
    .filter((b) => b.genre && !onType(b))
    .sort((a, b) => stats.genreCounts[a.genre as string] - stats.genreCounts[b.genre as string] || byRating(a, b))[0]

  const fileName = `shelf-portrait-${year}.png`
  const caption = `My ${year} in books: ${plural(stats.bookCount, 'book')}, ${num(stats.pages)} pages. Apparently I'm ${main.name}. ${HASHTAG}`
  const withImage = async (handle: (blob: Blob) => void | Promise<void>) => {
    if (!coverRef.current) return
    setSaving(true)
    setFailed(false)
    try {
      await document.fonts.ready
      await handle(await renderPng(coverRef.current))
    } catch {
      setFailed(true)
    } finally {
      setSaving(false)
    }
  }

  const footnotes: string[] = []
  if (stats.genreBasis < stats.bookCount) footnotes.push(`Genres were found for ${stats.genreBasis} of your ${stats.bookCount} books.`)
  if (stats.booksWithoutPages) footnotes.push(`${plural(stats.booksWithoutPages, 'book')} had no page count and ${stats.booksWithoutPages === 1 ? "isn't" : "aren't"} in the page total.`)
  if (note) footnotes.push(note)

  return (
    <main className={`result${opened ? ' is-open' : ''}`}>
      <p className="eyebrow">{opened ? `Your ${year} in books` : `We read your ${year}`}</p>
      <h1 className="result-title">{opened ? <>You are <em>{main.name}</em></> : 'We wrote a book about you'}</h1>

      <button
        className={`flip${opened ? ' flipped' : ''}`}
        onClick={() => setOpened(true)}
        aria-disabled={opened}
        aria-label={opened ? `Your book cover: ${main.name}. ${main.line}` : 'Open your book'}
      >
        <span className="flip-face flip-wrap" aria-hidden="true">
          <span className="wrap-label">A book about you</span>
          <span className="wrap-year">{year}</span>
          <span className="wrap-hint">Tap to open</span>
        </span>
        <span className="flip-face flip-cover" aria-hidden="true">
          <span className="cv-scale">
            <Cover ref={coverRef} stats={stats} personality={personality} year={year} name={name} colour={colour} />
          </span>
        </span>
      </button>

      {opened && (
        <>
          <section className="controls rise">
            <div className="actions">
              {shareable && (
                <button className="btn btn-solid" disabled={saving} onClick={() => withImage((blob) => shareImage(blob, fileName, caption))}>
                  {saving ? 'Preparing…' : 'Share your cover'}
                </button>
              )}
              <button className={`btn${shareable ? '' : ' btn-solid'}`} disabled={saving} onClick={() => withImage((blob) => download(blob, fileName))}>
                {saving && !shareable ? 'Preparing…' : 'Download your cover'}
              </button>
            </div>
            {failed && <p className="small" role="alert">The image could not be created in this browser.</p>}

            <label className="field">
              <span>Author name on the cover</span>
              <input value={name} maxLength={24} placeholder="A Reader" autoComplete="given-name" onChange={(e) => setName(e.target.value)} />
            </label>

            <div className="swatches" role="group" aria-label="Cover colour">
              {colours.map((c) => (
                <button
                  key={c.label}
                  className={c.colour === colour ? 'on' : ''}
                  style={{ backgroundColor: c.colour }}
                  aria-label={c.label}
                  aria-pressed={c.colour === colour}
                  title={c.label}
                  onClick={() => setColour(c.colour)}
                />
              ))}
            </div>
          </section>

          <article className="back rise">
            <p className="label">The back cover</p>
            <h2>About this reader</h2>
            <p className="lead">{main.meaning}</p>
            <p><b>Why you:</b> {main.why}</p>

            {habit && (
              <div className="aside">
                <p className="label">Also</p>
                <h3>{habit.name}</h3>
                <p>{habit.meaning} {habit.why}</p>
              </div>
            )}

            <p className="label section">The year in numbers</p>
            <dl className="figures">
              <div><dd>{num(stats.bookCount)}</dd><dt>{stats.bookCount === 1 ? 'book' : 'books'}</dt></div>
              <div><dd>{num(stats.pages)}</dd><dt>pages</dt></div>
              <div><dd>{num(stats.authorCount)}</dd><dt>{stats.authorCount === 1 ? 'author' : 'authors'}</dt></div>
              <div><dd>{stats.genreBasis ? stats.genreCount : '—'}</dd><dt>{stats.genreCount === 1 ? 'genre' : 'genres'}</dt></div>
            </dl>

            {longest?.pages && (
              <>
                <p className="label section">Longest read</p>
                <div className="longest">
                  <div className="jacket" style={{ backgroundColor: type.colour }}>
                    <div className="jacket-plain" aria-hidden={jacket ? true : undefined}>
                      <b>{longest.title}</b>
                      <span>{longest.author}</span>
                    </div>
                    {jacket && <img src={jacket} alt={`Cover of ${longest.title}`} onError={() => setJacket(null)} />}
                  </div>
                  <div>
                    <h3>{longest.title}</h3>
                    <p className="muted">{longest.author}</p>
                    <p>
                      {num(longest.pages)} pages
                      {longestShare >= 5 && stats.bookCount > 1 ? `, which is ${longestShare}% of everything you read this year.` : '.'}
                    </p>
                  </div>
                </div>
              </>
            )}

            <p className="label section">For the record</p>
            <dl className="record">
              {stats.favourite && <Row label="Favourite">{stats.favourite.title} <Stars n={stats.favourite.rating} /></Row>}
              {stats.finishedAnyway && <Row label="Finished anyway">{stats.finishedAnyway.title} <Stars n={stats.finishedAnyway.rating} /></Row>}
              {mostYou && <Row label={`Peak ${main.name.replace(/^The /, '')}`}>{mostYou.title}</Row>}
              {twist && <Row label="Out of character">{twist.title} <span className="muted">({twist.genre})</span></Row>}
              {stats.topGenre && <Row label="Top genre">{stats.topGenre.name} <span className="muted">({plural(stats.topGenre.count, 'book')})</span></Row>}
              {stats.topAuthor && stats.topAuthor.count > 1 && <Row label="Most-read author">{stats.topAuthor.name} <span className="muted">({plural(stats.topAuthor.count, 'book')})</span></Row>}
              {stats.busiestMonth && <Row label="Busiest month">{stats.busiestMonth.name} <span className="muted">({plural(stats.busiestMonth.count, 'book')})</span></Row>}
              {stats.droughtDays && <Row label="Longest gap">{stats.droughtDays} days between books</Row>}
              {stats.ratedCount > 0 && <Row label="Average rating">{stats.avgRating.toFixed(1)} out of 5</Row>}
            </dl>

            {footnotes.length > 0 && <p className="small footnote">{footnotes.join(' ')}</p>}
          </article>

          <button className="link rise" onClick={onRestart}>Try another file</button>
        </>
      )}
    </main>
  )
}
