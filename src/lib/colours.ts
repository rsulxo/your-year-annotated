import type { Stats } from './types'

export const GENRE_COLOURS = ['#F9C6D3', '#D9C8F5', '#C8EBD9', '#FFF1B8', '#F4A7BB', '#BBA4EC', '#9FDCC0', '#FFE27A', '#F7B89B']
const UNKNOWN_COLOUR = '#FFFDF8'

/** Colour for a genre, most-read genres first; cream when the genre is unknown. */
export function genreColourOf(stats: Stats): (genre?: string) => string {
  const order = Object.entries(stats.genreCounts).sort((a, b) => b[1] - a[1]).map(([g]) => g)
  return (genre) => {
    const i = genre ? order.indexOf(genre) : -1
    return i < 0 ? UNKNOWN_COLOUR : GENRE_COLOURS[i % GENRE_COLOURS.length]
  }
}
