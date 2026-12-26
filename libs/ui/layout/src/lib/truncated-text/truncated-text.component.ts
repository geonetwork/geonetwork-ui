import {
  AfterViewChecked,
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  Input,
  NgZone,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  ViewChild,
  inject,
  ChangeDetectionStrategy,
} from '@angular/core'

import { NgIconComponent, provideIcons } from '@ng-icons/core'
import { iconoirExpand } from '@ng-icons/iconoir'
import { MatButtonModule } from '@angular/material/button'
import { CdkScrollable, OverlayModule } from '@angular/cdk/overlay'
import { ButtonComponent } from '@geonetwork-ui/ui/inputs'
import { CellPopinComponent } from '../cell-popin/cell-popin.component'
import { TranslatePipe } from '@ngx-translate/core'

@Component({
  selector: 'gn-ui-truncated-text',
  standalone: true,
  imports: [
    TranslatePipe,
    MatButtonModule,
    OverlayModule,
    ButtonComponent,
    CellPopinComponent,
    NgIconComponent,
  ],
  providers: [provideIcons({ iconoirExpand })],
  templateUrl: './truncated-text.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [],
  host: { class: 'flex items-center h-full' },
})
export class TruncatedTextComponent
  implements AfterViewInit, AfterViewChecked, OnChanges, OnDestroy
{
  private readonly cd = inject(ChangeDetectorRef)
  private readonly ngZone = inject(NgZone)

  @Input() text = ''
  @Input() extraClass = ''
  @Input() scrollContainer!: ElementRef | HTMLElement
  @Input() cdkScrollContainer!: CdkScrollable

  @ViewChild('textElement') textElement: ElementRef<HTMLElement>

  isTextTruncated = false

  private textChanged = false
  private observedElement: HTMLElement
  private readonly resizeObserver = new ResizeObserver(() =>
    this.checkTextTruncation()
  )

  ngAfterViewInit() {
    this.textChanged = false
    this.checkTextTruncation()
  }

  ngOnChanges(changes: SimpleChanges) {
    if ('text' in changes) this.textChanged = true
  }

  ngAfterViewChecked() {
    if (!this.textChanged) return
    this.textChanged = false
    this.checkTextTruncation()
  }

  ngOnDestroy() {
    this.resizeObserver.disconnect()
  }

  private checkTextTruncation() {
    const element = this.textElement.nativeElement
    const isTextTruncated = element.scrollWidth > element.clientWidth
    if (isTextTruncated !== this.isTextTruncated) {
      this.isTextTruncated = isTextTruncated
      this.ngZone.run(() => this.cd.detectChanges())
    }
    this.observeTextElement()
  }

  private observeTextElement() {
    const element = this.textElement.nativeElement
    if (element === this.observedElement) return
    this.observedElement = element
    this.resizeObserver.disconnect()
    this.resizeObserver.observe(element)
  }
}
