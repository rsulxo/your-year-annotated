/** The look of each reader type: its emblem, card colour and collector number. */

const MAIN: [string, string, string][] = [
  ['The Escapist', '🗺️', '#D9C8F5'],
  ['The Futurist', '🚀', '#BBA4EC'],
  ['The Hopeless Romantic', '💌', '#F9C6D3'],
  ['The Armchair Detective', '🔎', '#FFE27A'],
  ['The Night Owl', '🦉', '#F4A7BB'],
  ['The Time Traveller', '⏳', '#F7B89B'],
  ['The Old Soul', '🕯️', '#FFF1B8'],
  ['The People Watcher', '👀', '#C8EBD9'],
  ['The Curious Mind', '🔭', '#9FDCC0'],
  ['The Self-Improver', '🌱', '#C8EBD9'],
  ['The Young at Heart', '🎈', '#F4A7BB'],
  ['The Seeker', '🧭', '#FFF1B8'],
  ['The Omnivore', '🍱', '#F7B89B'],
  ['The Uncatalogued', '❓', '#FFF8F0'],
]

const HABITS: [string, string, string][] = [
  ['The Speed Demon', '⚡', '#FFE27A'],
  ['The Binger', '🍿', '#F9C6D3'],
  ['The Chunky Book Champion', '🧱', '#F7B89B'],
  ['The Generous Critic', '🌟', '#FFF1B8'],
  ['The Tough Crowd', '🧐', '#D9C8F5'],
  ['The Steady Turner', '🐢', '#C8EBD9'],
]

const ALL = [...MAIN, ...HABITS]

export const TYPE_COUNT = ALL.length

export interface TypeStyle {
  emblem: string
  colour: string
  /** Position in the full set, e.g. 3 of 20. */
  number: number
}

export function styleOf(name: string): TypeStyle {
  const i = ALL.findIndex(([n]) => n === name)
  if (i < 0) return { emblem: '📚', colour: '#D9C8F5', number: 0 }
  return { emblem: ALL[i][1], colour: ALL[i][2], number: i + 1 }
}
