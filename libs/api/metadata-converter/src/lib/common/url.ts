let serverBaseUrl = 'http://localhost/'

/**
 * Sets the URL against which relative URLs are resolved where there is no
 * `window`, i.e. when the application is rendered by a server: it should be
 * the public URL of the application
 */
export function setServerBaseUrl(url: string) {
  serverBaseUrl = url
}

/**
 * URL against which relative URLs are resolved: the current page in a browser
 */
export function getDefaultBaseUrl(): string {
  return typeof window !== 'undefined'
    ? window.location.toString()
    : serverBaseUrl
}

/**
 * Will return null if the URL is invalid, without throwing
 * @param url
 * @param location
 */
export function getAsValidUrl(
  url: string,
  location: string = getDefaultBaseUrl()
): URL | null {
  try {
    return new URL(url, location)
  } catch (e) {
    return null
  }
}
