import {
  AfterViewInit,
  Component,
  Input,
  OnDestroy,
  ElementRef,
  TemplateRef,
  ViewChild,
  Injector,
  ChangeDetectorRef,
  inject,
  ChangeDetectionStrategy,
} from '@angular/core'

import { provideIcons, NgIconComponent } from '@ng-icons/core'
import { iconoirReduce } from '@ng-icons/iconoir'
import { MatButtonModule } from '@angular/material/button'
import {
  OverlayModule,
  ConnectedPosition,
  ScrollDispatcher,
  CdkScrollable,
  CdkConnectedOverlay,
  OverlayContainer,
} from '@angular/cdk/overlay'
import { ButtonComponent } from '@geonetwork-ui/ui/inputs'
import { TranslatePipe } from '@ngx-translate/core'
@Component({
  selector: 'gn-ui-cell-popin',
  standalone: true,
  imports: [
    TranslatePipe,
    MatButtonModule,
    OverlayModule,
    ButtonComponent,
    NgIconComponent,
  ],
  providers: [provideIcons({ iconoirReduce })],
  templateUrl: './cell-popin.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: [],
})
export class CellPopinComponent implements AfterViewInit, OnDestroy {
  private scrollDispatcher = inject(ScrollDispatcher)
  private cdr = inject(ChangeDetectorRef)

  @Input() extraClass = ''
  @Input() cdkScrollContainer!: CdkScrollable
  /**
   * The popin is only shown while its anchor is visible in this container;
   * with a DOM element, the visibility in the page is checked instead
   */
  @Input() scrollContainer!: ElementRef | HTMLElement

  @ViewChild('anchorRef') anchorRef!: ElementRef

  protected isOpen = false
  protected isVisible = true
  protected overlayPositions: ConnectedPosition[] = [
    {
      originX: 'end',
      originY: 'top',
      overlayX: 'end',
      overlayY: 'top',
    },
    {
      originX: 'start',
      originY: 'top',
      overlayX: 'start',
      overlayY: 'top',
    },
  ]

  private firstCheck = true
  private intersectionObserver: IntersectionObserver

  private _activePopin = true

  @Input()
  set activePopin(active: boolean | undefined) {
    this._activePopin = !!active
    this.updateIntersectionObserver()
  }
  get activePopin(): boolean {
    return this._activePopin
  }

  ngAfterViewInit() {
    if (!this.activePopin) {
      return
    }

    if (this.cdkScrollContainer) {
      this.scrollDispatcher.register(this.cdkScrollContainer)
    }

    this.updateIntersectionObserver()
  }

  ngOnDestroy() {
    this.intersectionObserver?.disconnect()
    this.scrollDispatcher.deregister(this.cdkScrollContainer)
  }

  updateIntersectionObserver() {
    if (!this.scrollContainer || !this.anchorRef) {
      return
    }

    if (this.intersectionObserver) {
      this.intersectionObserver?.disconnect()
    }

    this.intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        const visible = entry.intersectionRatio >= 1

        // Ignore first visibility if first time opening it
        if (this.firstCheck && !visible) {
          this.firstCheck = false
          return
        }

        this.firstCheck = false

        if (this.isVisible !== visible) {
          this.isVisible = visible
          this.cdr.detectChanges()
        }
      },
      {
        root:
          this.scrollContainer instanceof ElementRef
            ? this.scrollContainer.nativeElement
            : null,
        threshold: 1.0,
      }
    )

    this.intersectionObserver.observe(this.anchorRef.nativeElement)
  }

  openOverlay() {
    this.isOpen = true
    this.cdr.markForCheck()
  }

  closeOverlay() {
    this.isOpen = false
    this.cdr.markForCheck()
  }
}
