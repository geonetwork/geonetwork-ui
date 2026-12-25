export const stripHtml = function (html: string): string {
  if (!html) return undefined
  // no DOMParser on the server: remove the tags and decode the common entities
  if (typeof DOMParser === 'undefined') {
    return html
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;/g, '\u00a0')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&amp;/g, '&')
  }
  const doc = new DOMParser().parseFromString(html, 'text/html')
  return doc.body.textContent || ''
}
