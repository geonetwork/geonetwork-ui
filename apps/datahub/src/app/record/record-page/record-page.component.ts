import { CommonModule } from '@angular/common'
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  OnDestroy,
  OnInit,
} from '@angular/core'
import { Meta } from '@angular/platform-browser'
import { marker } from '@biesbjerg/ngx-translate-extract-marker'
import {
  MdViewFacade,
  RecordMetaComponent,
} from '@geonetwork-ui/feature/record'
import {
  getMetadataQualityConfig,
  MetadataQualityConfig,
} from '@geonetwork-ui/util/app-config'
import { INITIAL_TRANSLATIONS_READY } from '@geonetwork-ui/util/i18n'
import { TranslateService } from '@ngx-translate/core'
import { catchError, EMPTY, from, of, Subscription, switchMap, tap } from 'rxjs'
import { TitleService } from '../../router/datahub-title.service'
import { RecordHeaderComponent } from '../record-header/record-header.component'
import { RecordMetadataComponent } from '../record-metadata/record-metadata.component'
import { NotificationsContainerComponent } from '@geonetwork-ui/feature/notifications'

@Component({
  selector: 'datahub-record-page',
  templateUrl: './record-page.component.html',
  styleUrls: ['./record-page.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    CommonModule,
    RecordMetadataComponent,
    RecordHeaderComponent,
    RecordMetaComponent,
    NotificationsContainerComponent,
  ],
})
export class RecordPageComponent implements OnInit, OnDestroy {
  mdViewFacade = inject(MdViewFacade)
  titleService = inject(TitleService)
  subscription: Subscription
  metadataQualityDisplay: boolean
  private meta = inject(Meta)
  private translate = inject(TranslateService)
  private initialTranslationsReady = inject(INITIAL_TRANSLATIONS_READY)

  constructor() {
    document.documentElement.classList.add('record-page-active')
    const cfg: MetadataQualityConfig =
      getMetadataQualityConfig() || ({} as MetadataQualityConfig)
    this.metadataQualityDisplay = cfg.ENABLED
  }

  ngOnInit() {
    this.subscription = this.mdViewFacade.metadata$
      .pipe(
        tap((metadata) => {
          if (metadata) {
            this.titleService.setTitle(metadata.title)
          }
        })
      )
      .subscribe()

    const key = marker('datahub.pageTitle.recordNotFound')
    this.subscription.add(
      this.mdViewFacade.error$
        .pipe(
          switchMap((error) => {
            if (!error?.notFound) {
              this.meta.removeTag('name="robots"')
              return EMPTY
            }
            this.meta.updateTag({ name: 'robots', content: 'noindex' })
            return from(this.initialTranslationsReady).pipe(
              switchMap(() => this.translate.get(key)),
              catchError(() => of(key))
            )
          })
        )
        .subscribe((title) =>
          this.titleService.setTitle(title === key ? 'Record not found' : title)
        )
    )
  }

  ngOnDestroy() {
    document.documentElement.classList.remove('record-page-active')
    this.subscription.unsubscribe()
    this.meta.removeTag('name="robots"')
  }
}
