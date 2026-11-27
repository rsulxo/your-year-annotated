import { Shot } from '../components/Annotated'
import { WRAPPED_YEAR } from '../lib/brand'
import { passageFor, tabsFor } from '../lib/passage'
import { sampleLibrary } from '../lib/sample'
import { computeStats, shelfBooks } from '../lib/stats'
import type { Stats } from '../lib/types'
import { everyPairing, everyType } from './allTypes'

/**
 * Development-only page (open /#types) that lays out the shareable image for every reader type,
 * and for the longest wording a file can produce, so their fit can be checked at a glance.
 */
export default function TypeGallery() {
  const base = computeStats(sampleLibrary, WRAPPED_YEAR, {})
  const tabs = tabsFor(shelfBooks(sampleLibrary, WRAPPED_YEAR, {}))
  const long = 'The Seven and a Half Deaths of Evelyn Hardcastle'
  const worst: Stats = {
    ...base,
    bookCount: 148,
    pages: 148_203,
    authorCount: 112,
    booksWithoutPages: 12,
    topGenre: { name: 'Self-Help & Psychology', count: 61 },
    busiestMonth: { name: 'September', count: 19 },
    longest: { title: long, pages: 1_296 },
    favourite: { title: 'The Hundred-Year-Old Man Who Climbed Out of the Window', rating: 4.5 },
    finishedAnyway: { title: long, rating: 1 },
    ratedCount: 100,
    avgRating: 3.4,
    droughtDays: 112,
  }
  const longTabs = [
    { genre: 'Self-Help & Psychology', count: 61, titles: [] },
    { genre: 'Religion & Spirituality', count: 40, titles: [] },
    { genre: 'Biography & Memoir', count: 22, titles: [] },
    { genre: 'Historical Fiction', count: 11, titles: [] },
  ]
  const chunky = everyPairing().find((p) => p.main.name === 'The Armchair Detective' && p.habit?.name === 'The Chunky Book Champion')

  return (
    <div className="gal">
      {chunky && (
        <figure>
          <figcaption>Longest wording</figcaption>
          <Shot passage={passageFor(worst, chunky, WRAPPED_YEAR)} tabs={longTabs} personality={chunky} year={WRAPPED_YEAR} name="Wilhelmina-Charlotte" />
        </figure>
      )}
      {everyType().map((p) => (
        <figure key={p.main.name}>
          <figcaption>{p.main.name}</figcaption>
          <Shot passage={passageFor(base, p, WRAPPED_YEAR)} tabs={tabs} personality={p} year={WRAPPED_YEAR} />
        </figure>
      ))}
    </div>
  )
}
