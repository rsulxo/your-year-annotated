import { describe, expect, it } from 'vitest'
import { classify } from './genres'
import { parseExport } from './parse'
import { personalityFor } from './personality'
import { computeStats, yearsIn } from './stats'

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
    expect(lib.books[0]).toMatchObject({ title: 'The Hunger Games', isbn: '9780439023481', pages: 374, year: 2026 })
    expect(lib.books[1].isbn).toBeUndefined()
    expect(lib.books[3].year).toBeNull()
    expect(yearsIn(lib.books)).toEqual([2026, 2025])
  })
  it('reads StoryGraph exports', () => {
    const sg = parseExport('Title,Authors,ISBN/UID,Read Status,Last Date Read\nDune,"Frank Herbert, Someone",9780441172719,read,2026/04/02\nX,Y,,to-read,\n')
    expect(sg).toMatchObject({ source: 'storygraph', hasPageColumn: false })
    expect(sg.books).toEqual([{ id: 'sg-0', title: 'Dune', author: 'Frank Herbert', isbn: '9780441172719', pages: undefined, year: 2026 }])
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
    expect(s.shortest?.title).toBe('The Hunger Games')
    expect(personalityFor(s).name).toBe('The Futurist')
  })
  it('includes undated books in all time and notes missing pages', () => {
    const s = computeStats(lib, 'all', lookups)
    expect(s).toMatchObject({ bookCount: 4, booksWithoutPages: 1, pages: 1086 })
    expect(s.topAuthor).toEqual({ name: 'Jane Austen', count: 2 })
  })
  it('handles no genre data', () => {
    expect(personalityFor(computeStats(lib, 2026, {})).name).toBe('The Uncatalogued')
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
