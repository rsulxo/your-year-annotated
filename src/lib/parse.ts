import Papa from 'papaparse'
import type { Book, Library } from './types'

type Row = Record<string, string | undefined>

const clean = (v: string | undefined) => (v ?? '').trim()

/** Goodreads wraps ISBNs as ="0439023483" so spreadsheets keep leading zeros. */
const cleanIsbn = (v: string | undefined) => clean(v).replace(/[^0-9Xx]/g, '')

/** "The Hunger Games (The Hunger Games, #1)" -> "The Hunger Games" */
const stripSeries = (title: string) => title.replace(/\s*\([^()]*#[^()]*\)\s*$/, '').trim() || title

/** Reads "2026/03/01", "2026-03-01" or a bare year. */
const dateOf = (v: string | undefined) => {
  const m = clean(v).match(/\b(1[89]\d{2}|20\d{2})(?:[/-](\d{1,2}))?(?:[/-](\d{1,2}))?/)
  if (!m) return { year: null }
  return { year: Number(m[1]), month: m[2] ? Number(m[2]) : undefined, day: m[3] ? Number(m[3]) : undefined }
}

const ratingOf = (v: string | undefined): number | undefined => {
  const n = parseFloat(clean(v))
  return Number.isFinite(n) && n > 0 ? n : undefined
}

const positiveInt = (v: string | undefined): number | undefined => {
  const n = parseInt(clean(v), 10)
  return Number.isFinite(n) && n > 0 ? n : undefined
}

function fromGoodreads(rows: Row[]): Book[] {
  return rows
    .filter((r) => clean(r['Exclusive Shelf']).toLowerCase() === 'read' && clean(r['Title']))
    .map((r, i) => ({
      id: clean(r['Book Id']) || `gr-${i}`,
      title: stripSeries(clean(r['Title'])),
      author: clean(r['Author']) || 'Unknown',
      isbn: cleanIsbn(r['ISBN13']) || cleanIsbn(r['ISBN']) || undefined,
      pages: positiveInt(r['Number of Pages']),
      rating: ratingOf(r['My Rating']),
      ...dateOf(r['Date Read']),
    }))
}

function fromStoryGraph(rows: Row[]): Book[] {
  return rows
    .filter((r) => clean(r['Read Status']).toLowerCase() === 'read' && clean(r['Title']))
    .map((r, i) => {
      const isbn = cleanIsbn(r['ISBN/UID'])
      return {
        id: `sg-${i}`,
        title: clean(r['Title']),
        // StoryGraph lists every author; the first is the primary one.
        author: clean(r['Authors']).split(',')[0].trim() || 'Unknown',
        isbn: isbn.length === 10 || isbn.length === 13 ? isbn : undefined,
        pages: positiveInt(r['Number of Pages'] ?? r['Pages']),
        rating: ratingOf(r['Star Rating']),
        ...dateOf(clean(r['Last Date Read']) || r['Dates Read']),
      }
    })
}

export class ExportError extends Error {}

export function parseExport(text: string): Library {
  const parsed = Papa.parse<Row>(text, { header: true, skipEmptyLines: true })
  const fields = parsed.meta.fields ?? []

  if (fields.includes('Exclusive Shelf')) {
    const books = fromGoodreads(parsed.data)
    if (!books.length) throw new ExportError('No books on your "read" shelf were found in this file.')
    return { source: 'goodreads', hasPageColumn: true, books }
  }
  if (fields.includes('Read Status')) {
    const books = fromStoryGraph(parsed.data)
    if (!books.length) throw new ExportError('No books marked as read were found in this file.')
    const hasPageColumn = fields.includes('Number of Pages') || fields.includes('Pages')
    return { source: 'storygraph', hasPageColumn, books }
  }
  throw new ExportError("This doesn't look like a Goodreads or StoryGraph export.")
}
