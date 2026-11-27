import { GOATCOUNTER_CODE } from './brand'

/**
 * Anonymous visit counting with GoatCounter: no cookies, and nothing from the reading list is sent.
 * Only the visit itself and the named events below are counted. Switched off until
 * GOATCOUNTER_CODE is set in brand.ts, and never active in development.
 */

declare global {
  interface Window {
    goatcounter?: { count?: (vars: { path: string; title?: string; event?: boolean }) => void }
  }
}

export type CountedEvent = 'page-made' | 'sample-viewed' | 'image-shared' | 'image-downloaded'

const TITLES: Record<CountedEvent, string> = {
  'page-made': 'Made a page from their own file',
  'sample-viewed': 'Looked at the sample page',
  'image-shared': 'Shared the image',
  'image-downloaded': 'Downloaded the image',
}

/** Loads GoatCounter's script, which counts the visit once it arrives. */
export function startCounting() {
  if (!GOATCOUNTER_CODE || !import.meta.env.PROD) return
  const script = document.createElement('script')
  script.async = true
  script.src = 'https://gc.zgo.at/count.js'
  script.dataset.goatcounter = `https://${GOATCOUNTER_CODE}.goatcounter.com/count`
  document.head.append(script)
}

export function countEvent(event: CountedEvent) {
  try {
    window.goatcounter?.count?.({ path: event, title: TITLES[event], event: true })
  } catch {
    // Counting must never get in the way of the page.
  }
}
