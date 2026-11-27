// Saves a file (Excel) to the computer
export function downloadBlob(data: Uint8Array, fileName: string, mime: string): void {
  const url = URL.createObjectURL(new Blob([data as unknown as BlobPart], { type: mime }))
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

// Opens the browser print window for a report. Choose "Save as PDF" as the destination.
export function printHtml(html: string): void {
  const frame = document.createElement('iframe')
  Object.assign(frame.style, {
    position: 'fixed',
    right: '0',
    bottom: '0',
    width: '0',
    height: '0',
    border: '0'
  })
  frame.srcdoc = html.replace('</head>', '<style>@page { size: A4 landscape; margin: 10mm; }</style></head>')
  frame.onload = () => {
    const win = frame.contentWindow
    if (!win) return
    win.focus()
    win.print()
    setTimeout(() => frame.remove(), 60_000)
  }
  document.body.appendChild(frame)
}