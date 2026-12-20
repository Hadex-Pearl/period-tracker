/**
 * Hands a file to the user. On phones this opens the share sheet (Save to Files,
 * open in Calendar, etc.); elsewhere it downloads the file. Returns false if the
 * user cancelled the share sheet.
 */
export async function shareFile(name: string, type: string, content: string): Promise<boolean> {
  const file = new File([content], name, { type })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return true
    } catch (e) {
      if ((e as Error).name === 'AbortError') return false
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return true
}
