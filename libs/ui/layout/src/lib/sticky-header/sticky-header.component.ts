import {
  AfterViewChecked,
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ContentChild,
  ElementRef,
  Input,
  NgZone,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  TemplateRef,
  ViewChild,
  inject,
} from '@angular/core'
import { animationFrameScheduler, fromEvent, Subscription } from 'rxjs'
import { throttleTime } from 'rxjs/operators'
import { CommonModule, DOCUMENT, isPlatformBrowser } from '@angular/common'

/**
 * This component will make a block that will stay sticky on the top of the page,
 * but will also shrink down to a minimum height when scrolling.
 * The ratio between minimum and nominal height is stored in the shrinkRatio
 * property, and can be used to change e.g. the opacity or size of child elements.
 * This component renders at z-index: 50 by default.
 * The first parent element with an overflow of `scroll` or `overflow` is considered
 * for scroll events.
 */

@Component({
  selector: 'gn-ui-sticky-header',
  templateUrl: './sticky-header.component.html',
  styleUrls: ['./sticky-header.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [CommonModule],
})
export class StickyHeaderComponent
  implements AfterViewInit, OnDestroy, OnInit, AfterViewChecked
{
  private changeDetector = inject(ChangeDetectorRef)
  private hostEl = inject(ElementRef, { host: true })
  private zone = inject(NgZone)
  private document = inject(DOCUMENT)
  // no scrolling on the server: the header is rendered with its full height
  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID))

  @Input() minHeightPx: number
  @Input() fullHeightPx: number
  @ContentChild(TemplateRef) template: TemplateRef<{ $implicit: number }>
  @ViewChild('outerContainer') outerContainer: ElementRef
  @ViewChild('innerContainer') innerContainer: ElementRef
  placeholderEl: HTMLElement
  // 1 means height is full, 0 means height is minimum; the page starts at the top,
  // and the server never scrolls
  expandRatio = 1
  scrollSub: Subscription
  parentScroll: number

  ngAfterViewInit() {
    if (!this.isBrowser) return
    this.scrollSub = fromEvent(window, 'scroll', {
      passive: true,
    })
      .pipe(
        throttleTime(0, animationFrameScheduler, {
          leading: true,
          trailing: true,
        })
      )
      .subscribe(this.updateSize.bind(this))
  }

  ngOnInit() {
    // the placeholder added next to the component on the server would break
    // the hydration (NG0500): it is only needed to measure the scroll
    if (!this.isBrowser) return
    this.placeholderEl = this.document.createElement('div')
    this.placeholderEl.style.position = 'absolute'
    this.placeholderEl.classList.add('sticky-header-placeholder')
    this.hostEl.nativeElement.insertAdjacentElement(
      'beforebegin',
      this.placeholderEl
    )
  }

  ngAfterViewChecked() {
    if (!this.isBrowser) return
    this.updateSize()
  }

  ngOnDestroy() {
    this.scrollSub?.unsubscribe()
    this.placeholderEl?.remove()
  }

  updateSize() {
    this.zone.runOutsideAngular(() => {
      if (window.scrollY === this.parentScroll) return
      this.parentScroll = window.scrollY

      const offsetTop = Math.max(
        0,
        this.parentScroll - this.placeholderEl.offsetTop
      )
      const newHeightPx = Math.max(
        this.minHeightPx,
        this.fullHeightPx - offsetTop
      )
      this.innerContainer.nativeElement.style.transform = `translate(0, ${
        newHeightPx - this.fullHeightPx
      }px)`
      this.expandRatio =
        (newHeightPx - this.minHeightPx) /
        (this.fullHeightPx - this.minHeightPx)
      this.changeDetector.detectChanges()
    })
  }
}
