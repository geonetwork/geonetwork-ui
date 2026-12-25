import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node'
import compression from 'compression'
import express from 'express'
import { join } from 'node:path'
import { existsSync, readFileSync } from 'node:fs'
import { request } from 'node:http'

const browserDistFolder = join(import.meta.dirname, '../browser')

// the static files are served under the base href of the build (e.g. /datahub/);
// the file is not on disk when the build loads this module to extract the routes
const indexFile = join(browserDistFolder, 'index.csr.html')
const baseHref =
  (existsSync(indexFile) &&
    readFileSync(indexFile, 'utf-8').match(/<base href="([^"]*)"/)?.[1]) ||
  '/'

const app = express()
const angularApp = new AngularNodeAppEngine()

/**
 * For local tests only: forward /geonetwork to the GeoNetwork given by
 * `GN_UI_DEV_PROXY_TARGET` (e.g. http://localhost:8080), as the dev server does
 * with proxy-config.js;
 * in production, a reverse proxy serves GeoNetwork next to the Datahub
 */
const devProxyTarget = process.env['GN_UI_DEV_PROXY_TARGET']
if (devProxyTarget) {
  app.use('/geonetwork', (req, res) => {
    const target = new URL(req.originalUrl, devProxyTarget)
    const proxyReq = request(
      target,
      {
        method: req.method,
        headers: { ...req.headers, host: target.host },
      },
      (proxyRes) => {
        // as proxy-config.js: the session cookies are sent with the pages too
        const cookies = proxyRes.headers['set-cookie']?.map((cookie) =>
          cookie.replace(/;\s*path=\/geonetwork\/?/i, '; Path=/')
        )
        res.writeHead(proxyRes.statusCode ?? 502, {
          ...proxyRes.headers,
          ...(cookies && { 'set-cookie': cookies }),
        })
        proxyRes.pipe(res)
      }
    )
    proxyReq.on('error', () => res.sendStatus(502))
    req.pipe(proxyReq)
  })
}

/**
 * Compress the responses, as the nginx image does
 */
app.use(compression())

/**
 * Serve static files from /browser
 */
app.use(
  baseHref,
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
    // as in the nginx image: the configuration and the translations can change
    // without their name changing, they must not be cached
    setHeaders: (res, path) => {
      if (/\.(toml|json|html)$/.test(path)) {
        res.setHeader(
          'Cache-Control',
          'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0'
        )
      }
    },
  })
)

/**
 * Handle all other requests by rendering the Angular application.
 */
app.use((req, res, next) => {
  if (process.env['GN_UI_DEBUG_HTTP'])
    console.log('[render] start', Date.now() % 100000, req.url)
  angularApp
    .handle(req)
    .then((response) => {
      if (process.env['GN_UI_DEBUG_HTTP'])
        console.log('[render] done', Date.now() % 100000, req.url)
      if (!response) return next()
      // the language of the rendered page depends on the request: the language
      // chosen by the user (cookie), otherwise the one asked by the browser
      res.setHeader('Vary', 'Accept-Language, Cookie')
      return writeResponseToNodeResponse(response, res)
    })
    .catch(next)
})

if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = process.env['PORT'] || 4000
  app.listen(port, (error) => {
    if (error) {
      throw error
    }
    console.log(`Node Express server listening on http://localhost:${port}`)
  })
}

/**
 * Request handler used by the Angular CLI (for dev-server and during build)
 */
export const reqHandler = createNodeRequestHandler(app)
