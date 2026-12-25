/**
 * Servers which the tests are allowed to call: the applications load DuckDB from
 * the external ones to read the data files
 */
const ALLOWED_HOSTS = [
  'localhost', // requests redirected to the local GeoNetwork by another intercept
  'cdn.jsdelivr.net',
  'extensions.duckdb.org',
]

const PLACEHOLDER_IMAGE =
  '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#ddd"/></svg>'

// Firefox does not always give the right type; HEAD requests are used to check
// whether an image exists, so they should not succeed
const isImage = (req: { resourceType: string; method: string }, path: string) =>
  req.resourceType === 'image' ||
  (req.method === 'GET' && /\.(png|jpe?g|gif|svg|webp)$/i.test(path))

/**
 * Prevents the tests from depending on external servers. Images, tiles and
 * basemaps are replaced, other requests fail as if the server was unreachable.
 *
 * This should be called before anything else, so that the requests stubbed by a
 * test take precedence. The requests which should be stubbed appear as "blocked"
 * in the Cypress log.
 */
export function blockExternalRequests() {
  cy.intercept({ hostname: /^(?!localhost$)/ }, (req) => {
    const { hostname, pathname } = new URL(req.url)
    if (ALLOWED_HOSTS.includes(hostname)) {
      req.continue()
    } else if (isImage(req, pathname)) {
      req.reply({
        headers: {
          'content-type': 'image/svg+xml',
          'access-control-allow-origin': '*',
        },
        body: PLACEHOLDER_IMAGE,
      })
    } else if (/\.(pbf|mvt)$/.test(pathname)) {
      req.reply({ statusCode: 204 }) // empty vector tile
    } else if (pathname.endsWith('/style.json')) {
      req.reply({ version: 8, sources: {}, layers: [] })
    } else {
      Cypress.log({ name: 'blocked', message: `${req.method} ${req.url}` })
      req.destroy()
    }
  })
}
