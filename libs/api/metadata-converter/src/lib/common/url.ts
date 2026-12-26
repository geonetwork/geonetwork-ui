/**
 * Will return null if the URL is invalid, without throwing
 * @param url
 * @param location
 */
export function getAsValidUrl(
  url: string | null | undefined,
  location: string = window.location.toString()
): URL | null {
  try {
    return new URL(url as string, location)
  } catch (e) {
    return null
  }
}
