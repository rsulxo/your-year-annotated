/**
 * A night sky for the table and the shareable image: a scatter of small stars at
 * uneven sizes and brightness, a few four-pointed sparkles and a crescent moon. The positions come
 * from a fixed seed, so the sky is the same every time and in every export.
 */

const W = 360
const H = 640
const GOLD = '#FFF1B8'

function scatter() {
  let x = 20260
  const next = () => {
    x = (x * 1103515245 + 12345) & 0x7fffffff
    return x / 0x7fffffff
  }
  const stars = Array.from({ length: 64 }, () => ({
    cx: +(next() * W).toFixed(1),
    cy: +(next() * H).toFixed(1),
    r: +(0.6 + next() * next() * 1.9).toFixed(2),
    o: +(0.3 + next() * 0.6).toFixed(2),
  }))
  const sparkles = Array.from({ length: 13 }, () => ({
    // kept to the left and right edges, clear of the cards and the writing
    x: +(next() < 0.5 ? 8 + next() * 30 : W - 38 + next() * 30).toFixed(1),
    y: +(14 + next() * (H - 28)).toFixed(1),
    s: +(5 + next() * 7).toFixed(1),
    o: +(0.6 + next() * 0.35).toFixed(2),
  }))
  return { stars, sparkles }
}

const SKY = scatter()

/** A four-pointed star with pinched sides, centred on 0,0. */
const sparkle = (s: number) => `M0 ${-s}Q0 0 ${s} 0Q0 0 0 ${s}Q0 0 ${-s} 0Q0 0 0 ${-s}Z`

export function Sky() {
  return (
    <svg className="sky" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {/* a thin crescent moon in the top corner */}
      <path d="M318 22a17 17 0 1 0 14 27a14 14 0 1 1-14-27z" fill={GOLD} opacity="0.9" />
      {SKY.stars.map((s, i) => (
        <circle key={i} cx={s.cx} cy={s.cy} r={s.r} fill={GOLD} opacity={s.o} />
      ))}
      {SKY.sparkles.map((s, i) => (
        <path key={i} className="sky-sparkle" d={sparkle(s.s)} transform={`translate(${s.x} ${s.y})`} fill={GOLD} opacity={s.o} style={{ animationDelay: `${(i * 0.7) % 4}s` }} />
      ))}
    </svg>
  )
}
