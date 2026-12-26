import {
  ChangeDetectionStrategy,
  Component,
  ContentChild,
  ElementRef,
  Input,
  TemplateRef,
  ViewChild,
  OnDestroy,
  ChangeDetectorRef,
  AfterViewInit,
  inject,
} from '@angular/core'
import { NgIcon, provideIcons } from '@ng-icons/core'
import { CommonModule } from '@angular/common'
import { matAdd, matRemove } from '@ng-icons/material-icons/baseline'

let nextContentId = 0

@Component({
  selector: 'gn-ui-expandable-panel',
  templateUrl: './expandable-panel.component.html',
  styleUrls: ['./expandable-panel.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [CommonModule, NgIcon],
  viewProviders: [provideIcons({ matAdd, matRemove })],
})
export class ExpandablePanelComponent implements AfterViewInit, OnDestroy {
  private readonly changeDetector = inject(ChangeDetectorRef)

  @Input() title?: string
  @Input() iconColor? = ''
  @ContentChild('titleTemplate') titleTemplate?: TemplateRef<HTMLElement>
  @ViewChild('contentDiv') contentDiv?: ElementRef
  readonly contentId = `gn-ui-expandable-panel-content-${nextContentId++}`

  private _collapsed = true
  /**
   * Projected content is instantiated even while the panel is collapsed. Use this to
   * create costly content (e.g. a map) only once the panel has been opened.
   */
  hasBeenOpened = false
  private contentObserver?: ResizeObserver

  ngAfterViewInit() {
    if (this.contentDiv) {
      this.contentObserver = new ResizeObserver(() => {
        this.changeDetector.detectChanges()
      })
      this.contentObserver.observe(this.contentDiv.nativeElement)
    }
  }

  @Input() set collapsed(value: boolean) {
    this._collapsed = value
    if (!value) this.hasBeenOpened = true
  }

  get collapsed(): boolean {
    return this._collapsed
  }

  toggle(): void {
    this.collapsed = !this.collapsed
  }

  ngOnDestroy() {
    if (this.contentObserver) {
      this.contentObserver.disconnect()
    }
  }
}
