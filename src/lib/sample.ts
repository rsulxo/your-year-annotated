import type { Library } from './types'

const year = new Date().getFullYear()

const rows: [string, string, number, string][] = [
  ['The Way of Kings', 'Brandon Sanderson', 1007, 'Fantasy'],
  ['Words of Radiance', 'Brandon Sanderson', 1087, 'Fantasy'],
  ['Mistborn', 'Brandon Sanderson', 541, 'Fantasy'],
  ['A Wizard of Earthsea', 'Ursula K. Le Guin', 183, 'Fantasy'],
  ['The Left Hand of Darkness', 'Ursula K. Le Guin', 304, 'Science Fiction'],
  ['Piranesi', 'Susanna Clarke', 245, 'Fantasy'],
  ['Project Hail Mary', 'Andy Weir', 476, 'Science Fiction'],
  ['Pride and Prejudice', 'Jane Austen', 279, 'Romance'],
  ['Persuasion', 'Jane Austen', 249, 'Romance'],
  ['And Then There Were None', 'Agatha Christie', 264, 'Mystery & Crime'],
  ['The Thursday Murder Club', 'Richard Osman', 382, 'Mystery & Crime'],
  ['Wolf Hall', 'Hilary Mantel', 653, 'Historical Fiction'],
  ['Animal Farm', 'George Orwell', 112, 'Classics'],
  ['Educated', 'Tara Westover', 334, 'Biography & Memoir'],
  ['Sapiens', 'Yuval Noah Harari', 443, 'History'],
  ['Atomic Habits', 'James Clear', 320, 'Self-Help & Psychology'],
  ['The Hobbit', 'J.R.R. Tolkien', 310, 'Fantasy'],
  ['Circe', 'Madeline Miller', 393, 'Fantasy'],
]

export const sampleLibrary: Library = {
  source: 'sample',
  hasPageColumn: true,
  books: rows.map(([title, author, pages, presetGenre], i) => ({
    id: `sample-${i}`,
    title,
    author,
    pages,
    presetGenre,
    year,
  })),
}
