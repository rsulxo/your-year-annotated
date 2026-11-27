import { Cover } from '../components/Cover'
import '../components/result.css'
import { WRAPPED_YEAR } from '../lib/brand'
import { sampleLibrary } from '../lib/sample'
import { computeStats } from '../lib/stats'
import { styleOf } from '../lib/typeStyle'
import { everyPairing, everyType } from './allTypes'

/**
 * Development-only page (open /#types) that lays out the book cover for every
 * reader type, so their fit can be checked at a glance.
 */
export default function TypeGallery() {
  // Stress the cover with the largest numbers and longest names it should ever see.
  const stats = {
    ...computeStats(sampleLibrary, WRAPPED_YEAR, {}),
    bookCount: 2345,
    pages: 1234567,
    authorCount: 1890,
    genreCount: 24,
    topGenre: { name: 'Religion & Spirituality', count: 9 },
    favourite: { title: 'The Hundred-Year-Old Man Who Climbed Out of the Window and Disappeared', rating: 5 },
    longest: { title: 'Miss Peregrine’s Home for Peculiar Children: The Graphic Novel', pages: 1200 },
  }
  const all = [...everyType(), ...everyPairing()]

  return (
    <div className="gal">
      {all.map((p, i) => (
        <section key={i} className="gal-item" data-name={`${p.main.name}${p.habit ? ` + ${p.habit.name}` : ''}`}>
          <div className="gal-cover">
            <Cover stats={stats} personality={p} year={WRAPPED_YEAR} name={i % 2 ? 'Bartholomew Featherstonehaugh' : ''} colour={styleOf(p.main.name).colour} />
          </div>
        </section>
      ))}
    </div>
  )
}
