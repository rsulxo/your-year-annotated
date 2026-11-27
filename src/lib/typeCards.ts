/**
 * The tarot artwork used on the cards: Pamela Colman Smith's illustrations for the
 * Rider-Waite-Smith deck (1909-10), public domain, via Wikimedia Commons. See CREDITS.md.
 */

export interface CardArt {
  /** File name in public/cards, without the extension. */
  slug: string
  /** The card's own name, as printed on it. */
  name: string
}

const art = (slug: string, name: string): CardArt => ({ slug, name })

export const ART: Record<string, CardArt> = {
  fool: art('fool', 'The Fool'),
  magician: art('magician', 'The Magician'),
  'high-priestess': art('high-priestess', 'The High Priestess'),
  empress: art('empress', 'The Empress'),
  emperor: art('emperor', 'The Emperor'),
  hierophant: art('hierophant', 'The Hierophant'),
  'two-of-cups': art('two-of-cups', 'Two of Cups'),
  chariot: art('chariot', 'The Chariot'),
  strength: art('strength', 'Strength'),
  hermit: art('hermit', 'The Hermit'),
  'wheel-of-fortune': art('wheel-of-fortune', 'Wheel of Fortune'),
  justice: art('justice', 'Justice'),
  'hanged-man': art('hanged-man', 'The Hanged Man'),
  temperance: art('temperance', 'Temperance'),
  tower: art('tower', 'The Tower'),
  'three-of-wands': art('three-of-wands', 'Three of Wands'),
  moon: art('moon', 'The Moon'),
  'page-of-wands': art('page-of-wands', 'Page of Wands'),
  'seven-of-cups': art('seven-of-cups', 'Seven of Cups'),
  'eight-of-pentacles': art('eight-of-pentacles', 'Eight of Pentacles'),
  'nine-of-cups': art('nine-of-cups', 'Nine of Cups'),
  'ace-of-cups': art('ace-of-cups', 'Ace of Cups'),
  'nine-of-pentacles': art('nine-of-pentacles', 'Nine of Pentacles'),
  'eight-of-wands': art('eight-of-wands', 'Eight of Wands'),
  'two-of-wands': art('two-of-wands', 'Two of Wands'),
  'ten-of-wands': art('ten-of-wands', 'Ten of Wands'),
  'six-of-swords': art('six-of-swords', 'Six of Swords'),
  'ten-of-cups': art('ten-of-cups', 'Ten of Cups'),
  'six-of-cups': art('six-of-cups', 'Six of Cups'),
  'four-of-pentacles': art('four-of-pentacles', 'Four of Pentacles'),
}

/** Which card stands for each reader type. */
const BY_TYPE: Record<string, string> = {
  'The Escapist': 'fool',
  'The Futurist': 'three-of-wands',
  'The Hopeless Romantic': 'two-of-cups',
  'The Armchair Detective': 'justice',
  'The Night Owl': 'moon',
  'The Time Traveller': 'wheel-of-fortune',
  'The Old Soul': 'hermit',
  'The People Watcher': 'high-priestess',
  'The Curious Mind': 'magician',
  'The Self-Improver': 'temperance',
  'The Young at Heart': 'page-of-wands',
  'The Seeker': 'hierophant',
  'The Omnivore': 'seven-of-cups',
  'The Uncatalogued': 'hanged-man',
  'The Speed Demon': 'chariot',
  'The Binger': 'tower',
  'The Chunky Book Champion': 'strength',
  'The Generous Critic': 'empress',
  'The Tough Crowd': 'emperor',
  'The Steady Turner': 'eight-of-pentacles',
}

export const artFor = (typeName: string): CardArt => ART[BY_TYPE[typeName] ?? 'fool']

/** The first card depends on how much was read: a small start, a contented year, a full garden, or a year at speed. */
export function yearArtFor(bookCount: number): CardArt {
  if (bookCount <= 6) return ART['ace-of-cups']
  if (bookCount <= 24) return ART['nine-of-cups']
  if (bookCount <= 49) return ART['nine-of-pentacles']
  return ART['eight-of-wands']
}
export const ART_CREDIT = 'Card artwork by Pamela Colman Smith, from the Rider-Waite-Smith tarot (1909–10). Public domain, via Wikimedia Commons.'
