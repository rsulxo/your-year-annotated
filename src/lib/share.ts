import { toBlob } from 'html-to-image'

let warmedUp = false

/** Render a node as a PNG at 3x its laid-out size (360 x 640 becomes 1080 x 1920). */
export async function renderPng(node: HTMLElement): Promise<Blob> {
  // The node may sit inside scaled or rotated wrappers on the page; the image must not inherit any of that.
  const options = { pixelRatio: 3, width: node.offsetWidth, height: node.offsetHeight, style: { transform: 'none', margin: '0' } }
  if (!warmedUp) {
    // Safari drops web fonts on the first render; a throwaway pass fixes it.
    await toBlob(node, options)
    warmedUp = true
  }
  const blob = await toBlob(node, options)
  if (!blob) throw new Error('Could not create the image.')
  return blob
}

/**
 * Pins every line break in place and returns a function that undoes it.
 *
 * The image is laid out a second time when it is drawn, and letters can come out a hair wider or
 * narrower than on the page. A line that only just fitted then wraps differently, while each block
 * keeps the height it had, which leaves blank lines or overlapping ones. With the breaks pinned,
 * the image cannot re-wrap. Words must be wrapped in elements with the class "w".
 */
export function freezeLines(root: HTMLElement): () => void {
  const blocks = new Map<HTMLElement, HTMLElement[]>()
  root.querySelectorAll<HTMLElement>('.w').forEach((word) => {
    const block = word.closest<HTMLElement>('p, h2, li')
    if (block) blocks.set(block, [...(blocks.get(block) ?? []), word])
  })
  // Measure everything before changing anything.
  const starts: HTMLElement[] = []
  for (const [block, words] of blocks) {
    let top = words[0].offsetTop
    for (const word of words.slice(1)) {
      if (word.offsetTop - top > 5) {
        // When the new line begins with a highlight, break before the whole highlight. A break placed
        // inside it would leave the highlight's opening edge behind as a sliver on the line above.
        let start = word
        while (start.parentElement && start.parentElement !== block && !start.previousSibling) start = start.parentElement
        starts.push(start)
      }
      top = word.offsetTop
    }
  }
  const added = starts.map((start) => {
    const br = document.createElement('br')
    start.before(br)
    return br
  })
  for (const block of blocks.keys()) block.style.whiteSpace = 'nowrap'
  return () => {
    added.forEach((br) => br.remove())
    for (const block of blocks.keys()) block.style.whiteSpace = ''
  }
}

export function download(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

const asFile = (blob: Blob, fileName: string) => new File([blob], fileName, { type: 'image/png' })

/** True on phones and other browsers that can hand an image to the native share sheet. */
export function canShareImages(): boolean {
  try {
    return !!navigator.canShare?.({ files: [asFile(new Blob(), 'x.png')] })
  } catch {
    return false
  }
}

export async function shareImage(blob: Blob, fileName: string, text: string): Promise<void> {
  try {
    await navigator.share({ files: [asFile(blob, fileName)], text })
  } catch (err) {
    if ((err as Error).name !== 'AbortError') throw err
  }
}
