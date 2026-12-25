import { inject, Injectable } from '@angular/core'
import {
  FetchBackend,
  HttpBackend,
  HttpEvent,
  HttpRequest,
} from '@angular/common/http'
import { Observable, tap } from 'rxjs'
import { getGlobalConfig } from '@geonetwork-ui/util/app-config'

const isAbsolute = (url: string) => /^[a-z]+:\/\//i.test(url)

/**
 * HTTP backend of the server: sends the requests with `fetch` and, if the
 * `GN4_API_URL_INTERNAL` environment variable is set, sends the requests to the
 * GeoNetwork API to this URL, as the public URL of the configuration file (often
 * relative) may not be reachable from the server.
 * This happens after all the interceptors, so that the HTTP transfer cache stores
 * the responses under the URL used by the browser.
 */
@Injectable()
export class InternalApiUrlBackend implements HttpBackend {
  private fetchBackend = inject(FetchBackend)
  private internalUrl = process.env['GN4_API_URL_INTERNAL']?.replace(/\/$/, '')
  private debug = !!process.env['GN_UI_DEBUG_HTTP']

  handle(req: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
    const url = this.toInternalUrl(req.url)
    const request = url === req.url ? req : req.clone({ url })
    if (!this.debug) return this.fetchBackend.handle(request)
    const start = Date.now()
    return this.fetchBackend.handle(request).pipe(
      tap({
        next: (event: HttpEvent<unknown>) =>
          'status' in event &&
          console.log(
            `[http] ${req.method} ${request.urlWithParams} ${event.status} ${Date.now() - start}ms`
          ),
        error: (error) =>
          console.log(
            `[http] ${req.method} ${request.urlWithParams} ERROR ${error.message}`
          ),
      })
    )
  }

  private toInternalUrl(url: string): string {
    if (!this.internalUrl) return url
    const publicUrl = getGlobalConfig().GN4_API_URL.replace(/\/$/, '')
    if (url.startsWith(publicUrl)) {
      return `${this.internalUrl}${url.slice(publicUrl.length)}`
    }
    // a relative public URL may have been resolved against the URL of the page
    if (!isAbsolute(publicUrl) && isAbsolute(url)) {
      const { pathname, search } = new URL(url)
      if (pathname.startsWith(publicUrl)) {
        return `${this.internalUrl}${pathname.slice(publicUrl.length)}${search}`
      }
    }
    return url
  }
}
