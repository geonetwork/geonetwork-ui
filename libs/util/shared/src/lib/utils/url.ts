/**
 * Removes the given search params from the URL completely; this is case-insensitive
 * @param url
 * @param searchParams
 */
export function removeSearchParams(
  url: string,
  searchParams: string[]
): string {
  const toDelete = []
  const urlObj = new URL(url, window.location.toString())
  const keysLower = searchParams.map((p) => p.toLowerCase())
  for (const param of urlObj.searchParams.keys()) {
    if (keysLower.indexOf(param.toLowerCase()) > -1) {
      toDelete.push(param)
    }
  }
  toDelete.map((param) => urlObj.searchParams.delete(param))
  return urlObj.toString()
}

/**
 * Replaces a placeholder in the URL; the value is encoded if the placeholder is in the search params
 * @param url
 * @param placeholder
 * @param value
 */
export function replaceUrlPlaceholder(
  url: string,
  placeholder: string,
  value: string
): string {
  const isInSearchParams = url.split(placeholder)[0].includes('?')
  return url.replace(placeholder, () =>
    isInSearchParams ? encodeURIComponent(value) : value
  )
}
