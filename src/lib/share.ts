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
