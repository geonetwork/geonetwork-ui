import {
  distinctUntilChanged,
  fromEvent,
  map,
  of,
  shareReplay,
  startWith,
} from 'rxjs'

/**
 * This returns true when the screen size is under 768px, which is the mobile threshold.
 */
const MOBILE_MAX_WIDTH = 768

/**
 * On the server, the screen size is unknown: the desktop layout is rendered
 */
export function getIsMobile() {
  if (typeof window === 'undefined') return of(false)
  return fromEvent(window, 'resize').pipe(
    startWith(window.innerWidth),
    map(() => window.innerWidth < MOBILE_MAX_WIDTH),
    distinctUntilChanged(),
    shareReplay({ bufferSize: 1, refCount: true })
  )
}
