import {
  Component,
  AfterViewInit,
  ElementRef,
  Input,
  ViewChild,
  OnDestroy,
  OnChanges,
  SimpleChanges,
  TemplateRef,
  Renderer2,
  ViewContainerRef,
  EmbeddedViewRef,
  inject,
  ChangeDetectionStrategy,
} from '@angular/core'
import tippy, { Instance, Plugin } from 'tippy.js'

const hideOnEscape: Plugin = {
  name: 'hideOnEscape',
  defaultValue: true,
  fn({ hide }) {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') hide()
    }
    return {
      onShow: () => document.addEventListener('keydown', onKeyDown),
      onHide: () => document.removeEventListener('keydown', onKeyDown),
    }
  },
}

@Component({
  selector: 'gn-ui-popover',
  templateUrl: './popover.component.html',
  styleUrls: ['./popover.component.css'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [],
})
export class PopoverComponent implements AfterViewInit, OnChanges, OnDestroy {
  private viewContainerRef = inject(ViewContainerRef)
  private renderer = inject(Renderer2)

  @ViewChild('popoverContent', { static: false }) popoverContent: ElementRef
  @Input() content: string | TemplateRef<any>
  @Input() theme:
    'light' | 'light-border' | 'translucent' | 'material' | 'dark' | ''
  /** Accessible name of the content, needed when it cannot take the focus by itself, e.g. an icon */
  @Input() label: string

  private tippyInstance: Instance
  private view: EmbeddedViewRef<any>

  private getContent(): string | HTMLElement {
    if (this.content instanceof TemplateRef) {
      if (this.view) {
        this.view.destroy()
      }
      this.view = this.viewContainerRef.createEmbeddedView(this.content)
      this.view.detectChanges()
      const wrapper = this.renderer.createElement('div') // Create a wrapper div
      this.view.rootNodes.forEach((node) => {
        this.renderer.appendChild(wrapper, node) // Append each root node to the wrapper
      })
      return wrapper
    }
    return this.content
  }

  ngAfterViewInit(): void {
    this.tippyInstance = tippy(this.popoverContent.nativeElement as Element, {
      content: this.getContent(),
      allowHTML: true,
      theme: this.theme,
      interactive: true,
      appendTo: () => document.body,
      aria: { content: 'describedby', expanded: false },
      plugins: [hideOnEscape],
    })
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['theme']) {
      this.theme = changes['theme'].currentValue
      if (this.tippyInstance) {
        this.tippyInstance.setProps({ theme: this.theme })
      }
    }
    if (changes['content']) {
      this.content = changes['content'].currentValue
      if (this.tippyInstance) {
        this.tippyInstance.setContent(this.getContent())
      }
    }
  }

  show() {
    this.tippyInstance?.show()
  }

  showWithSpace(event: Event) {
    if (!this.label) return
    event.preventDefault()
    this.show()
  }

  ngOnDestroy(): void {
    if (this.tippyInstance) {
      this.tippyInstance.destroy()
    }
    if (this.view) {
      this.view.destroy()
    }
  }
}
