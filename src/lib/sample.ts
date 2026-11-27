import { WRAPPED_YEAR } from './brand'
import type { Library } from './types'

const year = WRAPPED_YEAR

// title, author, pages, genre, rating, month, day
const rows: [string, string, number, string, number, number, number][] = [
  ['Atomic Habits', 'James Clear', 320, 'Self-Help & Psychology', 4, 1, 9],
  ['Piranesi', 'Susanna Clarke', 245, 'Fantasy', 5, 1, 21],
  ['And Then There Were None', 'Agatha Christie', 264, 'Mystery & Crime', 4, 2, 2],
  ['Pride and Prejudice', 'Jane Austen', 279, 'Romance', 5, 2, 20],
  ['Sapiens', 'Yuval Noah Harari', 443, 'History', 4, 3, 15],
  ['The Left Hand of Darkness', 'Ursula K. Le Guin', 304, 'Science Fiction', 4, 4, 3],
  ['A Wizard of Earthsea', 'Ursula K. Le Guin', 183, 'Fantasy', 4, 4, 12],
  ['Wolf Hall', 'Hilary Mantel', 653, 'Historical Fiction', 3, 5, 30],
  ['Mistborn', 'Brandon Sanderson', 541, 'Fantasy', 5, 7, 4],
  ['The Way of Kings', 'Brandon Sanderson', 1007, 'Fantasy', 5, 7, 19],
  ['Words of Radiance', 'Brandon Sanderson', 1087, 'Fantasy', 5, 7, 28],
  ['The Hobbit', 'J.R.R. Tolkien', 310, 'Fantasy', 5, 7, 30],
  ['Project Hail Mary', 'Andy Weir', 476, 'Science Fiction', 5, 8, 16],
  ['The Thursday Murder Club', 'Richard Osman', 382, 'Mystery & Crime', 2, 9, 1],
  ['Educated', 'Tara Westover', 334, 'Biography & Memoir', 4, 9, 22],
  ['Animal Farm', 'George Orwell', 112, 'Classics', 4, 10, 5],
  ['Persuasion', 'Jane Austen', 249, 'Romance', 4, 10, 18],
  ['Circe', 'Madeline Miller', 393, 'Fantasy', 5, 11, 8],
]

export const sampleLibrary: Library = {
  source: 'sample',
  hasPageColumn: true,
  books: rows.map(([title, author, pages, presetGenre, rating, month, day], i) => ({
    id: `sample-${i}`,
    title,
    author,
    pages,
    presetGenre,
    rating,
    year,
    month,
    day,
  })),
}
