interface Rule {
  genre: string
  kind: 'fiction' | 'nonfiction' | 'any'
  words: string[]
}

// Order matters: earlier rules win ties.
const RULES: Rule[] = [
  { genre: 'Fantasy', kind: 'fiction', words: ['fantasy', 'magic', 'wizards', 'dragons', 'fairy tales'] },
  { genre: 'Science Fiction', kind: 'fiction', words: ['science fiction', 'dystopia', 'aliens', 'time travel', 'space'] },
  { genre: 'Romance', kind: 'fiction', words: ['romance', 'love stories', 'man-woman relationships'] },
  { genre: 'Mystery & Crime', kind: 'fiction', words: ['mystery', 'detective', 'crime', 'murder'] },
  { genre: 'Thriller', kind: 'fiction', words: ['thriller', 'suspense', 'espionage', 'spy stories'] },
  { genre: 'Horror', kind: 'fiction', words: ['horror', 'ghost', 'vampires', 'supernatural'] },
  { genre: 'Historical Fiction', kind: 'fiction', words: ['historical fiction', 'fiction, historical', 'historical'] },
  { genre: 'Humour', kind: 'fiction', words: ['humor', 'humour', 'satire'] },
  { genre: 'Short Stories', kind: 'fiction', words: ['short stories'] },
  { genre: 'True Crime', kind: 'nonfiction', words: ['true crime', 'murderers', 'serial murder'] },
  { genre: 'Biography & Memoir', kind: 'nonfiction', words: ['biography', 'autobiograph', 'memoir'] },
  { genre: 'Self-Help & Psychology', kind: 'nonfiction', words: ['self-help', 'psychology', 'personal growth', 'success', 'happiness', 'habit', 'self-actualization'] },
  { genre: 'Business', kind: 'nonfiction', words: ['business', 'economics', 'management', 'leadership', 'finance', 'entrepreneur', 'investing'] },
  { genre: 'Science & Nature', kind: 'nonfiction', words: ['science', 'physics', 'biology', 'nature', 'evolution', 'astronomy', 'mathematics', 'neuroscience', 'medicine'] },
  { genre: 'Religion & Spirituality', kind: 'nonfiction', words: ['religio', 'spiritual', 'christian', 'islam', 'buddhis', 'bible', 'faith', 'qur', 'theology'] },
  { genre: 'Philosophy', kind: 'nonfiction', words: ['philosophy', 'ethics'] },
  { genre: 'Politics & Society', kind: 'nonfiction', words: ['politic', 'sociology', 'social', 'feminis', 'race relations'] },
  { genre: 'History', kind: 'nonfiction', words: ['history'] },
  { genre: 'Travel', kind: 'nonfiction', words: ['travel', 'voyages'] },
  { genre: 'Food & Cooking', kind: 'nonfiction', words: ['cooking', 'cookbook', 'food'] },
  // Last, so a stray "comics" tag on a prose book loses ties to its real genre.
  { genre: 'Graphic Novels', kind: 'any', words: ['graphic novel', 'comics', 'comic books', 'manga'] },
  { genre: 'Poetry', kind: 'any', words: ['poetry', 'poems'] },
]

const FICTION_FALLBACKS: [string, string[]][] = [
  ['Young Adult', ['young adult']],
  ["Children's", ['juvenile', 'children']],
  ['Classics', ['classic']],
  ['Literary Fiction', ['literary', 'literature']],
]

/** Reduce Open Library's free-form subjects to one genre, or null if nothing is known. */
export function classify(subjects: string[]): string | null {
  const subs = subjects.slice(0, 60).map((s) => s.toLowerCase())
  if (!subs.length) return null

  const markedNonfiction = subs.some((s) => /non-?fiction/.test(s))
  const isFiction =
    !markedNonfiction &&
    subs.some((s) => (/\bfiction\b|fantasy/.test(s) || /\bnovels?\b/.test(s)) && !s.includes('graphic novel'))

  let best: string | null = null
  let bestScore = 0
  for (const rule of RULES) {
    if (rule.kind === 'fiction' && !isFiction) continue
    if (rule.kind === 'nonfiction' && isFiction) continue
    const score = subs.filter((s) => rule.words.some((w) => s.includes(w))).length
    if (score > bestScore) {
      best = rule.genre
      bestScore = score
    }
  }
  if (best) return best

  if (isFiction) {
    for (const [genre, words] of FICTION_FALLBACKS) {
      if (subs.some((s) => words.some((w) => s.includes(w)))) return genre
    }
    return 'General Fiction'
  }
  return 'General Nonfiction'
}
