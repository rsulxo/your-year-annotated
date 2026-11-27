import { ShareCard, TypeFace } from '../components/TypeCards'
import '../components/story.css'
import { sampleLibrary } from '../lib/sample'
import { computeStats, shelfBooks } from '../lib/stats'
import { styleOf } from '../lib/typeStyle'
import { everyPairing, everyType } from './allTypes'

/**
 * Development-only page (open /#types) that lays out the personality card and
 * share card for every reader type, so their fit can be checked at a glance.
 */
export default function TypeGallery() {
  const year = sampleLibrary.books[0].year as number
  const books = shelfBooks(sampleLibrary, year, {})
  // Stress the share card with the largest numbers and longest labels it should ever see.
  const stats = {
    ...computeStats(sampleLibrary, year, {}),
    bookCount: 2345,
    pages: 1234567,
    authorCount: 1890,
    genreCount: 24,
    topGenre: { name: 'Religion & Spirituality', count: 9 },
  }
  const all = [...everyType(), ...everyPairing()]

  return (
    <div className="gal">
      {all.map((p, i) => {
        const colour = styleOf(p.main.name).colour
        return (
          <section key={i} className="gal-item" data-name={`${p.main.name}${p.habit ? ` + ${p.habit.name}` : ''}`}>
            <div className="st-flip st-flipped" data-fit>
              <span className="st-face st-back" style={{ background: colour }}>
                <TypeFace personality={p} />
              </span>
            </div>
            <div className="st-meaning gal-meaning">
              <p>{p.main.meaning}</p>
              <p><b>Why you:</b> {p.main.why}</p>
              {p.habit && <p><b>{p.habit.name}:</b> <span className="st-habit-meaning">{p.habit.meaning} </span>{p.habit.why}</p>}
            </div>
            <div className="gal-poster" data-fit>
              <ShareCard books={books} stats={stats} personality={p} label="all time" colour={colour} />
            </div>
          </section>
        )
      })}
    </div>
  )
}
