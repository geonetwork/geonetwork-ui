export const stripHtml = function (
  html: string | null | undefined
): string | undefined {
  if (!html) return undefined
  const doc = new DOMParser().parseFromString(html, 'text/html')
  return doc.body.textContent || ''
}
