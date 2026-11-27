import { CREATOR } from '../lib/brand'
import { ART_CREDIT } from '../lib/typeCards'

/** Credits shown at the bottom of every page. */
export function Footer() {
  return (
    <footer className="foot">
      <p>{ART_CREDIT}</p>
      <p>
        Made by{' '}
        <a href={CREATOR.url} target="_blank" rel="noopener noreferrer" aria-label={`${CREATOR.handle} on Instagram (opens in a new tab)`}>
          {CREATOR.handle}
        </a>
      </p>
    </footer>
  )
}
