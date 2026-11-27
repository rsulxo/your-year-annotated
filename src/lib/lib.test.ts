import { describe, expect, it } from 'vitest'
import { everyPairing, everyType } from '../dev/allTypes'
import { classify } from './genres'
import { parseExport } from './parse'
import { passageFor } from './passage'
import { sampleLibrary } from './sample'
import { personalityFor } from './personality'
import { computeStats, yearsIn } from './stats'
import { styleOf, TYPE_COUNT } from './typeStyle'

const goodreads = `Book Id,Title,Author,ISBN,ISBN13,My Rating,Number of Pages,Date Read,Date Added,Exclusive Shelf,Read Count
1,"The Hunger Games (The Hunger Games, #1)",Suzanne Collins,"=""0439023483""","=""9780439023481""",5,374,2026/03/01,2026/02/01,read,2
2,Dune,Frank Herbert,"=""""","=""""",4,612,2026/05/10,2026/05/01,read,1
3,Emma,Jane Austen,"=""""","=""""",4,,2025/01/02,2025/01/01,read,1
4,Undated,Jane Austen,"=""""","=""""",0,100,,2020/01/01,read,1
5,Unread,Someone Else,"=""""","=""""",0,300,,2026/01/01,to-read,0
`

describe('parseExport', () => {
  const lib = parseExport(goodreads)
  it('keeps only the read shelf and cleans fields', () => {
    expect(lib.source).toBe('goodreads')
    expect(lib.books).toHaveLength(4)
    expect(lib.books[0]).toMatchObject({ title: 'The Hunger Games', isbn: '9780439023481', pages: 374, year: 2026, month: 3, day: 1, rating: 5 })
    expect(lib.books[1].isbn).toBeUndefined()
    expect(lib.books[3].year).toBeNull()
    expect(yearsIn(lib.books)).toEqual([2026, 2025])
  })
  it('reads StoryGraph exports', () => {
    const sg = parseExport('Title,Authors,ISBN/UID,Read Status,Last Date Read\nDune,"Frank Herbert, Someone",9780441172719,read,2026/04/02\nX,Y,,to-read,\n')
    expect(sg).toMatchObject({ source: 'storygraph', hasPageColumn: false })
    expect(sg.books[0]).toMatchObject({ title: 'Dune', author: 'Frank Herbert', isbn: '9780441172719', year: 2026, month: 4, day: 2 })
    expect(sg.books).toHaveLength(1)
  })
  it('rejects other files', () => {
    expect(() => parseExport('a,b\n1,2\n')).toThrow()
  })
})

describe('computeStats', () => {
  const lib = parseExport(goodreads)
  const lookups = { '9780439023481': { genre: 'Science Fiction' }, 'dune|frank herbert': { genre: 'Science Fiction' } }
  it('counts a year, each book once', () => {
    const s = computeStats(lib, 2026, lookups)
    expect(s).toMatchObject({ bookCount: 2, authorCount: 2, pages: 986, booksWithoutPages: 0, genreCount: 1, genreBasis: 2 })
    expect(s.topGenre).toEqual({ name: 'Science Fiction', count: 2 })
    expect(s.longest?.title).toBe('Dune')
    expect(s.items.map((i) => i.title)).toEqual(['The Hunger Games', 'Dune'])
    expect(s.favourite).toEqual({ title: 'The Hunger Games', rating: 5 })
    expect(s.avgRating).toBe(4.5)
    expect(s.busiestMonth?.name).toBe('March')
    expect(s.droughtDays).toBe(70)
    const p = personalityFor(s)
    expect(p.main.name).toBe('The Futurist')
    expect(p.main.why).toBe('All 2 books we found a genre for were Science Fiction.')
  })
  it('includes undated books in all time and notes missing pages', () => {
    const s = computeStats(lib, 'all', lookups)
    expect(s).toMatchObject({ bookCount: 4, booksWithoutPages: 1, pages: 1086 })
    expect(s.topAuthor).toEqual({ name: 'Jane Austen', count: 2 })
  })
  it('handles no genre data', () => {
    expect(personalityFor(computeStats(lib, 2026, {})).main.name).toBe('The Uncatalogued')
  })
})

describe('classify', () => {
  it('maps subjects to one genre', () => {
    expect(classify(['Fiction', 'Fantasy fiction', 'Magic', 'Juvenile fiction'])).toBe('Fantasy')
    expect(classify(['World War, 1939-1945', 'Fiction, historical', 'History'])).toBe('Historical Fiction')
    expect(classify(['History', 'Civilization'])).toBe('History')
    expect(classify(['Fiction'])).toBe('General Fiction')
    expect(classify(['History', 'World history', 'Non-Fiction', 'Science', 'Graphic novels', 'Comics & graphic novels'])).toBe('History')
    expect(classify(['Graphic novels', 'Comics & graphic novels', 'Fiction'])).toBe('Graphic Novels')
    expect(classify([])).toBeNull()
  })
})

describe('habit personalities', () => {
  const row = (i: number, date: string, pages = 300, rating = 4) => `${i},Book ${i},Author ${i},"=""""","=""""",${rating},${pages},${date},2026/01/01,read,1`
  const header = 'Book Id,Title,Author,ISBN,ISBN13,My Rating,Number of Pages,Date Read,Date Added,Exclusive Shelf,Read Count\n'
  const habit = (rows: string[]) => personalityFor(computeStats(parseExport(header + rows.join('\n')), 2026, {}, new Date(2026, 11, 1))).main.name
  it('spots a binge month', () => {
    expect(habit([row(1, '2026/01/05'), row(2, '2026/07/01'), row(3, '2026/07/09'), row(4, '2026/07/20'), row(5, '2026/07/28')])).toBe('The Binger')
  })
  it('spots long books and tough ratings', () => {
    expect(habit([row(1, '2026/01/05', 800), row(2, '2026/03/01', 700), row(3, '2026/05/09', 650), row(4, '2026/09/20')])).toBe('The Chunky Book Champion')
    expect(habit([row(1, '2026/01/05', 300, 2), row(2, '2026/03/01', 300, 3), row(3, '2026/05/09', 300, 3)])).toBe('The Tough Crowd')
  })
  it('spots steady readers', () => {
    expect(habit(Array.from({ length: 12 }, (_, m) => row(m, `2026/${m + 1}/10`, 300, 3.5)))).toBe('The Steady Turner')
  })
})

describe('reader types', () => {
  it('can reach every type, and each has its own number', () => {
    const names = everyType().map((p) => p.main.name)
    expect(new Set(names).size).toBe(TYPE_COUNT)
    expect(names.map((n) => styleOf(n).number).sort((a, b) => a - b)).toEqual(Array.from({ length: TYPE_COUNT }, (_, i) => i + 1))
  })
  it('pairs genre types with habit types', () => {
    const pairs = everyPairing()
    expect(pairs).toHaveLength(72)
    expect(pairs.every((p) => p.habit && styleOf(p.habit.name).number > 14)).toBe(true)
  })
})

describe('the annotated passage', () => {
  const stats = computeStats(sampleLibrary, 2026, {})
  it('gives every reader type its own chapter heading and a note for every highlight', () => {
    const passages = everyType().map((p) => passageFor(stats, p, 2026))
    expect(new Set(passages.map((p) => p.heading)).size).toBe(TYPE_COUNT)
    expect(passages.every((p) => p.marks.length >= 4 && p.marks.every((m) => m.text && m.note))).toBe(true)
  })
  it('still reads properly when the file has almost nothing in it', () => {
    const bare = { ...stats, bookCount: 1, authorCount: 1, pages: 0, topGenre: null, busiestMonth: null, longest: null, favourite: null, finishedAnyway: null, ratedCount: 0, droughtDays: null }
    const text = passageFor(bare, everyType()[13], 2026).paragraphs.map((para) => para.pieces.map((x) => (typeof x === 'string' ? x : x.text)).join('')).join(' ')
    expect(text).toBe('It was a year of 1 book. You kept company with 1 author along the way. Anyone reading over your shoulder would have struggled to place you: The Uncatalogued.')
  })
})
