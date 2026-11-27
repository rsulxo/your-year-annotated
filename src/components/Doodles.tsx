import type { CSSProperties, ReactNode } from 'react'

/** Small hand-cut shapes scattered behind each card, to keep the pastel pages from feeling flat. */

const SHAPES: Record<string, ReactNode> = {
  spark: <path d="M20 2 24 16 38 20 24 24 20 38 16 24 2 20 16 16Z" />,
  ring: <><circle cx="20" cy="20" r="15" /><circle cx="20" cy="20" r="7" fill="none" /></>,
  heart: <path d="M20 35C8 26 3 19 3 12.5 3 7 7 4 11.5 4c3.5 0 6.5 2 8.5 5 2-3 5-5 8.5-5C33 4 37 7 37 12.5 37 19 32 26 20 35Z" />,
  book: <><rect x="6" y="5" width="28" height="30" rx="3" /><path d="M13 5v30M19 14h9M19 20h9" fill="none" /></>,
  squiggle: <path d="M3 20q5.5-12 11 0t11 0 11 0" fill="none" strokeWidth="4.5" />,
  burst: <polygon points="20,1 24.6,10.9 35.4,8 31.6,18.4 39,26 28.6,27.4 26,38 20,30 14,38 11.4,27.4 1,26 8.4,18.4 4.6,8 15.4,10.9" />,
}

interface Doodle {
  shape: keyof typeof SHAPES
  size: number
  colour: string
  rotate: number
  at: CSSProperties
}

const LAYOUTS: Doodle[][] = [
  [
    { shape: 'spark', size: 40, colour: '#FFE27A', rotate: 10, at: { top: 44, right: 22 } },
    { shape: 'squiggle', size: 58, colour: '#3D3A4B', rotate: -10, at: { bottom: 92, left: 12 } },
    { shape: 'ring', size: 50, colour: '#F4A7BB', rotate: 0, at: { top: '22%', left: -16 } },
  ],
  [
    { shape: 'burst', size: 50, colour: '#F4A7BB', rotate: -8, at: { top: 40, left: 16 } },
    { shape: 'book', size: 40, colour: '#BBA4EC', rotate: 14, at: { bottom: 96, right: 16 } },
    { shape: 'spark', size: 26, colour: '#FFFDF8', rotate: 0, at: { top: '18%', right: 30 } },
  ],
  [
    { shape: 'heart', size: 38, colour: '#F4A7BB', rotate: 12, at: { top: 42, right: 20 } },
    { shape: 'spark', size: 34, colour: '#FFE27A', rotate: -12, at: { bottom: 100, left: 14 } },
    { shape: 'squiggle', size: 52, colour: '#3D3A4B', rotate: 8, at: { bottom: 78, right: 70 } },
  ],
  [
    { shape: 'ring', size: 46, colour: '#9FDCC0', rotate: 0, at: { top: 38, left: 14 } },
    { shape: 'burst', size: 44, colour: '#FFE27A', rotate: 10, at: { bottom: 90, right: 12 } },
    { shape: 'book', size: 32, colour: '#F7B89B', rotate: -14, at: { top: '16%', right: -6 } },
  ],
]

export function Doodles({ variant }: { variant: number }) {
  const layout = LAYOUTS[variant % LAYOUTS.length]
  return (
    <div className="doodles" aria-hidden="true">
      {layout.map((d, i) => (
        <svg
          key={`${variant}-${i}`}
          viewBox="0 0 40 40"
          width={d.size}
          height={d.size}
          fill={d.colour}
          stroke="#3D3A4B"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          style={{ ...d.at, rotate: `${d.rotate}deg`, animationDelay: `${i * 0.5}s` }}
        >
          {SHAPES[d.shape]}
        </svg>
      ))}
    </div>
  )
}
