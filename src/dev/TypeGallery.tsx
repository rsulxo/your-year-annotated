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
  // The year card at its extremes.
  const years = [
    { ...base, bookCount: 1, pages: 96, authorCount: 1, genreCount: 1 },
    { ...base, bookCount: 77, pages: 28431, authorCount: 61 },
    { ...base, bookCount: 2345, pages: 1234567, authorCount: 1890, genreCount: 24 },
  ]
  const fortunes = fortunesFor(base, types[0], books, WRAPPED_YEAR)

  return (
    <div className="gal">
      {types.map((p) => (
        <section key={p.main.name} className="gal-item" data-name={p.main.name}><TypeCard personality={p} /></section>
      ))}
      {years.map((s) => (
        <section key={s.bookCount} className="gal-item" data-name={`Year card: ${s.bookCount}`}><YearCard stats={s} /></section>
      ))}
      {fortunes.map((f) => (
        <section key={f.title} className="gal-item" data-name={`Fortune: ${f.title}`}><FortuneCard fortune={f} year={WRAPPED_YEAR} /></section>
      ))}
    </div>
  )
}
