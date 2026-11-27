export interface Palette {
  id: string
  label: string
  bg: string
  card: string
  ink: string
  accent: string
}

export const PALETTES: Palette[] = [
  { id: 'reading-room', label: 'Reading Room', bg: '#2f4a3c', card: '#ecdcb0', ink: '#2b2622', accent: '#b3322b' },
  { id: 'sage', label: 'Sage', bg: '#c3d1b8', card: '#f6efdc', ink: '#2f3a30', accent: '#a8472f' },
  { id: 'blush', label: 'Blush', bg: '#efc6c9', card: '#fbf3e6', ink: '#3d2b33', accent: '#c2415d' },
  { id: 'lilac', label: 'Lilac', bg: '#cfc3ea', card: '#f7f1e3', ink: '#2e2a45', accent: '#6b4bb8' },
  { id: 'butter', label: 'Butter', bg: '#f2dc8d', card: '#fffaf0', ink: '#3a3324', accent: '#d1492e' },
  { id: 'midnight', label: 'Midnight', bg: '#1e2440', card: '#e9dfc4', ink: '#1f2238', accent: '#c0392b' },
]
