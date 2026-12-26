import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  Input,
  OnInit,
  ViewChild,
  inject,
} from '@angular/core'
import { CommonModule } from '@angular/common'
import {
  NgIconComponent,
  provideIcons,
  provideNgIconsConfig,
} from '@ng-icons/core'
import { matErrorOutlineOutline } from '@ng-icons/material-icons/outline'
import { TranslatePipe } from '@ngx-translate/core'

let nextContentId = 0

@Component({
  selector: 'gn-ui-popup-alert',
  templateUrl: './popup-alert.component.html',
  styleUrls: ['./popup-alert.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [CommonModule, NgIconComponent, TranslatePipe],
  providers: [
    provideIcons({ matErrorOutlineOutline }),
    provideNgIconsConfig({
      size: '1.5em',
    }),
  ],
})
export class PopupAlertComponent implements OnInit {
  private changeDetector = inject(ChangeDetectorRef)

  @Input() icon: string
  @Input() type: 'danger' | 'warning' | 'info' = 'info'
  @Input() position: 'top' | 'bottom' = 'top'
  @ViewChild('content') content: ElementRef
  @ViewChild('message') message: ElementRef<HTMLElement>
  expanded = false
  timeout: ReturnType<typeof setTimeout> | undefined
  contentId = `gn-ui-popup-alert-content-${nextContentId++}`

  get showDuration() {
    const chars = this.content.nativeElement.innerHTML.length
    return Math.max(3000, chars * 20)
  }

  ngOnInit() {
    this.expandAndClose()
  }

  expand() {
    this.expanded = true
    this.changeDetector.detectChanges()
    clearTimeout(this.timeout)
  }

  expandAndClose() {
    this.expanded = true
    this.changeDetector.detectChanges()
    clearTimeout(this.timeout)
    this.timeout = setTimeout(() => {
      this.expanded = false
      this.changeDetector.detectChanges()
    }, this.showDuration)
  }

  collapse() {
    clearTimeout(this.timeout)
    this.expanded = false
    this.changeDetector.detectChanges()
  }

  handlePointerLeave() {
    if (this.expanded && !this.hasFocusWithin()) this.expandAndClose()
  }

  handleFocusOut(event: FocusEvent) {
    const next = event.relatedTarget as Node | null
    if (this.expanded && !this.message.nativeElement.contains(next))
      this.expandAndClose()
  }

  private hasFocusWithin() {
    const message = this.message?.nativeElement
    return !!message && message.contains(message.ownerDocument.activeElement)
  }
}
