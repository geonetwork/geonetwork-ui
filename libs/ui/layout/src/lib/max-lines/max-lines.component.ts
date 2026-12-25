import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  Input,
  OnDestroy,
  OnInit,
  ViewChild,
  inject,
  PLATFORM_ID,
} from '@angular/core'
import { CommonModule, isPlatformBrowser } from '@angular/common'
import { TranslatePipe } from '@ngx-translate/core'

@Component({
  selector: 'gn-ui-max-lines',
  templateUrl: './max-lines.component.html',
  styleUrls: ['./max-lines.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [CommonModule, TranslatePipe],
})
export class MaxLinesComponent implements OnInit, AfterViewInit, OnDestroy {
  private cdr = inject(ChangeDetectorRef)
  // nothing to measure on the server: the whole text is rendered
  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID))

  @Input() maxLines = 6

  isExpanded = false
  maxHeight = ''
  showToggleButton = false
  observer: ResizeObserver

  @ViewChild('container') container!: ElementRef

  ngOnInit() {
    // until the content is measured (never on the server), approximate the height
    // with the line height of the container, so that the text does not collapse
    // after being shown in full (layout shift)
    this.maxHeight = `${this.maxLines}lh`
  }

  ngAfterViewInit() {
    if (!this.isBrowser) return
    this.calculateMaxHeight()

    this.observer = new ResizeObserver((mutations) => {
      mutations.forEach(() => {
        this.calculateMaxHeight()
      })
    })

    this.observer.observe(this.container.nativeElement.children[0])
  }

  toggleDisplay() {
    this.isExpanded = !this.isExpanded
    this.calculateMaxHeight()
  }

  calculateMaxHeight() {
    const containerElement = this.container.nativeElement
    const contentElement = containerElement.children[0]
    const contentHeight = contentElement.getBoundingClientRect().height

    if (contentHeight) {
      if (contentHeight > this.maxLines * this.getLineHeight(contentElement)) {
        this.showToggleButton = true

        this.maxHeight = this.isExpanded
          ? `${contentHeight}px`
          : `${this.maxLines * this.getLineHeight(contentElement)}px`
      } else {
        this.showToggleButton = false
        this.maxHeight = `${contentHeight}px`
      }
      containerElement.setAttribute(
        'style',
        `max-height: ${this.maxHeight}; overflow: hidden`
      )

      this.cdr.detectChanges()
    }
  }

  getLineHeight(element: HTMLElement): number {
    const computedStyle = window.getComputedStyle(element)
    const lineHeight = parseFloat(computedStyle.lineHeight)
    const fontSize = parseFloat(computedStyle.fontSize || '14')
    const result = isNaN(lineHeight) ? fontSize * 1.2 : lineHeight // Use a default if line height is not specified
    return result
  }

  ngOnDestroy(): void {
    if (!this.observer) return
    this.observer.unobserve(this.container.nativeElement.children[0])
  }
}
