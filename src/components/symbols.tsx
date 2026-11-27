import type { ReactNode } from 'react'

/** Ink-line symbols for the cards, drawn on a 100 x 100 grid. */

const P = '#FFFDF8'

const SYMBOLS: Record<string, ReactNode> = {
  moon: (
    <>
      <path d="M62 16a36 36 0 1 0 22 60a30 30 0 1 1-22-60z" fill={P} />
      <path d="M26 22l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM80 30l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500z" fill={P} />
    </>
  ),
  planet: (
    <>
      <circle cx="50" cy="50" r="21" fill={P} />
      <ellipse cx="50" cy="50" rx="40" ry="11" transform="rotate(-20 50 50)" />
      <path d="M22 22l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500z" fill={P} />
    </>
  ),
  heart: <path d="M50 82C22 62 14 46 14 34c0-11 8-18 18-18 8 0 14 4 18 11 4-7 10-11 18-11 10 0 18 7 18 18 0 12-8 28-36 48z" fill={P} />,
  magnifier: (
    <>
      <circle cx="42" cy="42" r="24" fill={P} />
      <path d="M59 59l26 26M32 36a12 12 0 0 1 10-8" />
    </>
  ),
  owl: (
    <>
      <path d="M20 46a30 30 0 0 1 60 0v12a30 28 0 0 1-60 0zM22 30l10 8M78 30l-10 8" fill={P} />
      <circle cx="37" cy="48" r="10" />
      <circle cx="63" cy="48" r="10" />
      <circle cx="37" cy="48" r="3" fill="#3D3A4B" />
      <circle cx="63" cy="48" r="3" fill="#3D3A4B" />
      <path d="M50 56l-5 8h10z" fill={P} />
    </>
  ),
  hourglass: (
    <>
      <path d="M32 16c0 22 36 22 36 34s-36 12-36 34h36c0-22-36-22-36-34s36-12 36-34z" fill={P} />
      <path d="M26 16h48M26 84h48M44 74h12" />
    </>
  ),
  candle: (
    <>
      <rect x="40" y="46" width="20" height="36" fill={P} />
      <path d="M50 16c9 9 9 17 0 23c-9-6-9-14 0-23z" fill={P} />
      <path d="M50 39v7M28 84h44" />
    </>
  ),
  spectacles: (
    <>
      <circle cx="30" cy="54" r="16" fill={P} />
      <circle cx="70" cy="54" r="16" fill={P} />
      <path d="M46 52q4-6 8 0M14 52l-8-10M86 52l8-10" />
    </>
  ),
  key: (
    <>
      <circle cx="32" cy="34" r="16" fill={P} />
      <circle cx="32" cy="34" r="5" />
      <path d="M43 46l40 40M70 73l9-9M79 82l8-8" />
    </>
  ),
  sprout: (
    <>
      <path d="M50 58c-20 0-28-10-28-24c18 0 28 8 28 24zM50 46c18 0 26-10 26-24c-16 0-26 8-26 24z" fill={P} />
      <path d="M50 86V46M30 86h40" />
    </>
  ),
  kite: (
    <>
      <path d="M50 10l24 30-24 34-24-34z" fill={P} />
      <path d="M50 10v64M26 40h48M50 74q-10 6 0 12t-6 10" />
    </>
  ),
  compass: (
    <>
      <circle cx="50" cy="50" r="36" fill={P} />
      <path d="M50 20l8 30-8 30-8-30z" />
      <path d="M50 20l8 30h-16z" fill="#3D3A4B" />
    </>
  ),
  books: (
    <>
      <rect x="22" y="64" width="56" height="15" fill={P} />
      <rect x="28" y="47" width="50" height="15" fill={P} />
      <rect x="20" y="30" width="52" height="15" fill={P} />
      <path d="M30 64v15M36 47v15M28 30v15" />
    </>
  ),
  question: (
    <>
      <path d="M34 36a16 16 0 1 1 25 13c-7 5-9 8-9 15" />
      <circle cx="50" cy="78" r="2.500" fill="#3D3A4B" />
    </>
  ),
  bolt: <path d="M58 8L26 54h20l-6 38 34-50H54z" fill={P} />,
  tower: (
    <>
      <rect x="30" y="72" width="40" height="11" fill={P} />
      <rect x="34" y="60" width="38" height="11" fill={P} />
      <rect x="28" y="48" width="40" height="11" fill={P} />
      <rect x="33" y="36" width="38" height="11" fill={P} />
      <rect x="30" y="24" width="38" height="11" fill={P} />
      <rect x="36" y="12" width="34" height="11" fill={P} />
    </>
  ),
  tome: (
    <>
      <rect x="24" y="18" width="52" height="64" rx="4" fill={P} />
      <path d="M36 18v64M46 34h20M46 44h20M58 82v10l5-4 5 4V82" />
    </>
  ),
  star: <path d="M50 10l11 26 28 2-21 18 7 28-25-15-25 15 7-28L11 38l28-2z" fill={P} />,
  scales: (
    <>
      <path d="M50 18v66M34 84h32M20 30h60" />
      <path d="M8 54l12-24 12 24a12 8 0 0 1-24 0zM68 54l12-24 12 24a12 8 0 0 1-24 0z" fill={P} />
    </>
  ),
  sun: (
    <>
      <circle cx="50" cy="50" r="17" fill={P} />
      <path d="M50 8v14M50 78v14M8 50h14M78 50h14M20 20l10 10M70 70l10 10M80 20L70 30M30 70L20 80" />
    </>
  ),
  door: (
    <>
      <path d="M30 88V40a20 20 0 0 1 40 0v48z" fill={P} />
      <path d="M50 88V36l20 6M20 88h60" />
      <circle cx="45" cy="62" r="2" fill="#3D3A4B" />
    </>
  ),
  mountain: (
    <>
      <path d="M8 84l28-52 14 24 10-16 32 44z" fill={P} />
      <path d="M28 46l8 8 8-6M60 40l6 8" />
    </>
  ),
  wave: <path d="M8 36q10-12 21 0t21 0 21 0 21 0M8 54q10-12 21 0t21 0 21 0 21 0M8 72q10-12 21 0t21 0 21 0 21 0" />,
}

export function Symbol({ name, size = 120 }: { name: string; size?: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} fill="none" stroke="#3D3A4B" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      {SYMBOLS[name] ?? SYMBOLS.star}
    </svg>
  )
}
