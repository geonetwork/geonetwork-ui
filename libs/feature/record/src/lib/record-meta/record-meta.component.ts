import {
  ChangeDetectionStrategy,
  Component,
  Input,
  OnChanges,
  OnDestroy,
  inject,
} from '@angular/core'
import { Meta } from '@angular/platform-browser'
import { PlatformLocation } from '@angular/common'
import { CatalogRecord } from '@geonetwork-ui/common/domain/model/record'
import { removeWhitespace, stripHtml } from '@geonetwork-ui/util/shared'

@Component({
  selector: 'gn-ui-record-meta',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [],
})
export class RecordMetaComponent implements OnDestroy, OnChanges {
  private meta = inject(Meta)
  // gives the URL of the page on the server too, unlike window.location
  private platformLocation = inject(PlatformLocation)

  @Input() metadata: CatalogRecord

  ngOnChanges() {
    if (this.metadata?.title) {
      this.meta.addTag({ property: 'og:title', content: this.metadata.title })
      const description = this.getDescription()
      if (description) {
        this.meta.updateTag({ name: 'description', content: description })
        this.meta.addTag({ property: 'og:description', content: description })
      }
      this.meta.addTag({
        property: 'og:url',
        content: this.platformLocation.href,
      })
      if (this.metadata?.overviews?.length > 0) {
        for (const overview of this.metadata.overviews) {
          this.meta.addTag({
            property: 'og:image',
            content: overview.url.toString(),
          })
        }
      }
    }
  }

  /**
   * Plain text of the abstract, cut at about 200 characters, for the search
   * engines and link previews
   */
  private getDescription(): string | null {
    const text = removeWhitespace(
      stripHtml(this.metadata.abstract ?? '')
    )?.trim()
    if (!text) return null
    if (text.length <= 200) return text
    return `${text.slice(0, 200).replace(/\s+\S*$/, '')}…`
  }

  ngOnDestroy() {
    this.meta.removeTag('name="description"')
    this.meta.removeTag('property="og:description"')
    this.meta.removeTag('property="og:image"')
    this.meta.removeTag('property="og:url"')
    this.meta.removeTag('property="og:title"')
  }
}
