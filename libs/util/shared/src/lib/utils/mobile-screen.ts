import {
  distinctUntilChanged,
  fromEvent,
  map,
  shareReplay,
  startWith,
} from 'rxjs'

/**
 * This returns true when the screen size is under 768px, which is the mobile threshold.
 */
const MOBILE_MAX_WIDTH = 768

export function getIsMobile() {
  return fromEvent(window, 'resize').pipe(
    startWith(window.innerWidth),
    map(() => window.innerWidth < MOBILE_MAX_WIDTH),
    distinctUntilChanged(),
    shareReplay({ bufferSize: 1, refCount: true })
  )
}
