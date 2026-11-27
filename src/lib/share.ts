import { toBlob } from 'html-to-image'

export const STORY_WIDTH = 360
export const STORY_HEIGHT = 640
const FILE_NAME = 'book-wrapped.png'

export type Network = 'instagram' | 'x' | 'whatsapp' | 'tiktok' | 'facebook'

export const NETWORKS: { id: Network; label: string }[] = [
  { id: 'instagram', label: 'Instagram' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'whatsapp', label: 'WhatsApp' },
  { id: 'x', label: 'X' },
  { id: 'facebook', label: 'Facebook' },
]

let warmedUp = false

/** Render the story node as a 1080x1920 PNG. */
export async function renderPng(node: HTMLElement): Promise<Blob> {
  const options = { pixelRatio: 3, width: STORY_WIDTH, height: STORY_HEIGHT }
  if (!warmedUp) {
    // Safari drops web fonts on the first render; a throwaway pass fixes it.
    await toBlob(node, options)
    warmedUp = true
  }
  const blob = await toBlob(node, options)
  if (!blob) throw new Error('Could not create the image.')
  return blob
}

export function download(blob: Blob) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = FILE_NAME
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

async function copyImage(blob: Blob): Promise<boolean> {
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
    return true
  } catch {
    return false
  }
}

function composeUrl(network: Network, caption: string): string {
  const text = encodeURIComponent(caption)
  switch (network) {
    case 'x':
      return `https://twitter.com/intent/tweet?text=${text}`
    case 'whatsapp':
      return `https://wa.me/?text=${text}`
    case 'facebook':
      return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(location.origin)}`
    case 'instagram':
      return 'https://www.instagram.com/'
    case 'tiktok':
      return 'https://www.tiktok.com/upload'
  }
}

export type ShareResult = 'shared' | 'cancelled' | 'saved-and-copied' | 'saved'

/**
 * Phones: open the native share sheet with the image attached.
 * Desktop: save and copy the image, then open the network so the user can paste it.
 */
export async function shareTo(network: Network, blob: Blob, caption: string): Promise<ShareResult> {
  const file = new File([blob], FILE_NAME, { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text: caption })
      return 'shared'
    } catch (err) {
      if ((err as Error).name === 'AbortError') return 'cancelled'
      // Any other failure falls through to the desktop path.
    }
  }
  download(blob)
  const copied = await copyImage(blob)
  window.open(composeUrl(network, caption), '_blank', 'noopener')
  return copied ? 'saved-and-copied' : 'saved'
}
