import { CommonModule, DOCUMENT, isPlatformBrowser } from '@angular/common'
import {
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  inject,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  RESPONSE_INIT,
  TransferState,
} from '@angular/core'
import { Meta } from '@angular/platform-browser'
import {
  MdViewFacade,
  RecordMetaComponent,
} from '@geonetwork-ui/feature/record'
import {
  getMetadataQualityConfig,
  MetadataQualityConfig,
} from '@geonetwork-ui/util/app-config'
import { filter, from, Subscription, switchMap, take, tap } from 'rxjs'
import { ActivatedRoute, Router } from '@angular/router'
import { PlatformServiceInterface } from '@geonetwork-ui/common/domain/platform.service.interface'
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
  private document = inject(DOCUMENT)
  // set on the server only: status of the HTTP response
  private responseInit = inject(RESPONSE_INIT, { optional: true })
  private platformService = inject(PlatformServiceInterface)
  private route = inject(ActivatedRoute)
  private appRef = inject(ApplicationRef)
  // the page comes from the server if it holds a transfer state, on the first
  // navigation only: the transfer state is kept until the app is closed
  private renderedByServer =
    isPlatformBrowser(inject(PLATFORM_ID)) &&
    !inject(TransferState).isEmpty &&
    !inject(Router).navigated

  constructor() {
    this.document.documentElement.classList.add('record-page-active')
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
    // the server reads the record as an anonymous user, and the browser reuses its
    // response: a logged-in user must read it again (private record, editing rights),
    // once the app is stable, as the responses of the server are reused until then
    if (this.renderedByServer) {
      this.subscription.add(
        from(this.appRef.whenStable())
          .pipe(
            switchMap(() => this.platformService.isAnonymous()),
            filter((anonymous) => anonymous === false),
            take(1)
          )
          .subscribe(() =>
            this.mdViewFacade.loadFull(
              this.route.snapshot.paramMap.get('metadataUuid')
            )
          )
      )
    }
    this.subscription.add(
      this.mdViewFacade.error$.subscribe((error) => {
        if (error?.notFound) {
          this.meta.updateTag({ name: 'robots', content: 'noindex' })
          // a real 404 for the search engines, not a page that looks fine
          if (this.responseInit) this.responseInit.status = 404
        } else {
          this.meta.removeTag('name="robots"')
        }
      })
    )
  }

  ngOnDestroy() {
    this.document.documentElement.classList.remove('record-page-active')
    this.subscription.unsubscribe()
    this.meta.removeTag('name="robots"')
  }
}
