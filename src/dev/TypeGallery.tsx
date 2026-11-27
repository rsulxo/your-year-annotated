import '../components/reading.css'
import { FortuneCard, TypeCard, YearCard } from '../components/TarotCard'
import { WRAPPED_YEAR } from '../lib/brand'
import { fortunesFor } from '../lib/reading'
import { sampleLibrary } from '../lib/sample'
import { computeStats, shelfBooks } from '../lib/stats'
import { everyType } from './allTypes'

/**
 * Development-only page (open /#types) that lays out every card that can be dealt,
 * so their fit can be checked at a glance.
 */
export default function TypeGallery() {
  const base = computeStats(sampleLibrary, WRAPPED_YEAR, {})
  const books = shelfBooks(sampleLibrary, WRAPPED_YEAR, {})
  const types = everyType()
  const fortunes = fortunesFor(base, types[0], books, WRAPPED_YEAR)

  return (
    <div className="gal">
      {types.map((p) => (
        <section key={p.main.name} className="gal-item" data-name={`${p.main.name} (key)`}><TypeCard personality={p} /></section>
      ))}
      {[3, 12, 30, 60].map((n) => (
        <section key={n} className="gal-item" data-name={`Year card for ${n} books`}><YearCard bookCount={n} /></section>
      ))}
      {fortunes.map((f) => (
        <section key={f.title} className="gal-item" data-name={`Fortune: ${f.title}`}><FortuneCard fortune={f} /></section>
      ))}
    </div>
  )
}
