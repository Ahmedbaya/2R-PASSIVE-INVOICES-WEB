import { supabase } from './supabase'

const BUCKET = 'invoice-attachments'

const MIME_BY_EXT: Record<string, string> = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg'
}

function extOf(name: string): string {
  const i = name.lastIndexOf('.')
  return i < 0 ? '' : name.slice(i + 1).toLowerCase()
}

export function mimeFor(name: string): string | null {
  return MIME_BY_EXT[extOf(name)] ?? null
}

export function isImage(name: string): boolean {
  const m = mimeFor(name)
  return m === 'image/png' || m === 'image/jpeg'
}

// "<invoiceId>/1736000000000-scan_facture.pdf"  ->  "scan_facture.pdf"
export function displayName(path: string): string {
  const base = path.split('/').pop() ?? path
  return base.replace(/^\d+-/, '')
}

export async function fetchAttachment(
  path: string
): Promise<{ blob: Blob | null; error: string | null }> {
  const { data, error } = await supabase.storage.from(BUCKET).download(path)
  if (error || !data) return { blob: null, error: error?.message ?? 'Download failed' }
  return { blob: new Blob([data], { type: mimeFor(path) ?? data.type }), error: null }
}

// Saves the file to the computer
export async function saveAttachment(path: string): Promise<string | null> {
  const { blob, error } = await fetchAttachment(path)
  if (!blob) return error
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = displayName(path)
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
  return null
}