import { CommonModule } from '@angular/common'
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  Input,
  ViewChild,
} from '@angular/core'
import { MatDialogModule } from '@angular/material/dialog'
import { MatTabsModule } from '@angular/material/tabs'
import {
  Keyword,
  Organization,
  RecordKind,
  DatasetServiceDistribution,
} from '@geonetwork-ui/common/domain/model/record'
import { OrganizationsServiceInterface } from '@geonetwork-ui/common/domain/organizations.service.interface'
import { PlatformServiceInterface } from '@geonetwork-ui/common/domain/platform.service.interface'
import { SourcesService } from '@geonetwork-ui/feature/catalog'
import {
  EditDeleteReuseButtonsComponent,
  NotifyReuseFormComponent,
} from '@geonetwork-ui/feature/notify-reuse'
import { MdViewFacade } from '@geonetwork-ui/feature/record'
import { SearchService } from '@geonetwork-ui/feature/search'
import {
  ErrorComponent,
  ErrorType,
  MetadataCatalogComponent,
  MetadataContactComponent,
  MetadataDoiComponent,
  MetadataInfoComponent,
  MetadataQualityComponent,
  ServiceCapabilitiesComponent,
} from '@geonetwork-ui/ui/elements'
import { ButtonComponent } from '@geonetwork-ui/ui/inputs'
import { NgIcon, provideIcons, provideNgIconsConfig } from '@ng-icons/core'
import { iconoirAppWindow } from '@ng-icons/iconoir'
import {
  matChatOutline,
  matDeleteOutline,
  matEditOutline,
} from '@ng-icons/material-icons/outline'
import { TranslateDirective, TranslatePipe } from '@ngx-translate/core'
import { combineLatest, Observable } from 'rxjs'
import { filter, map, mergeMap, startWith } from 'rxjs/operators'
import { RecordApisComponent } from '../record-apis/record-apis.component'
import { RecordDataPreviewComponent } from '../record-data-preview/record-data-preview.component'
import { RecordDownloadsComponent } from '../record-downloads/record-downloads.component'
import { RecordFeatureCatalogComponent } from '../record-feature-catalog/record-feature-catalog.component'
import { RecordInternalLinksComponent } from '../record-internal-links/record-internal-links.component'
import { RecordLinkedRecordsComponent } from '../record-linked-records/record-linked-records.component'
import { RecordOtherlinksComponent } from '../record-otherlinks/record-otherlinks.component'
import { RecordUserFeedbacksComponent } from '../record-user-feedbacks/record-user-feedbacks.component'
import { RecordService } from '../record.service'

type DisplayCondition = (...links: unknown[][]) => boolean

/** a section is displayed when at least one of the lists has a link */
const hasLinks: DisplayCondition = (...links) =>
  links.some((list) => list?.length > 0)

@Component({
  selector: 'datahub-record-metadata',
  templateUrl: './record-metadata.component.html',
  styleUrls: ['./record-metadata.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    CommonModule,
    MatTabsModule,
    ErrorComponent,
    RecordUserFeedbacksComponent,
    RecordDownloadsComponent,
    RecordApisComponent,
    RecordOtherlinksComponent,
    MetadataInfoComponent,
    MetadataContactComponent,
    MetadataQualityComponent,
    MetadataCatalogComponent,
    RecordInternalLinksComponent,
    RecordDataPreviewComponent,
    ButtonComponent,
    ServiceCapabilitiesComponent,
    RecordFeatureCatalogComponent,
    RecordLinkedRecordsComponent,
    TranslateDirective,
    TranslatePipe,
    MetadataDoiComponent,
    NotifyReuseFormComponent,
    EditDeleteReuseButtonsComponent,
    NgIcon,
    MatDialogModule,
  ],
  viewProviders: [
    provideIcons({
      matChatOutline,
      iconoirAppWindow,
      matEditOutline,
      matDeleteOutline,
    }),
    provideNgIconsConfig({
      size: '1.5em',
    }),
  ],
})
export class RecordMetadataComponent {
  metadataViewFacade = inject(MdViewFacade)
  private searchService = inject(SearchService)
  private sourceService = inject(SourcesService)
  private orgsService = inject(OrganizationsServiceInterface)
  private readonly platformServiceInterface = inject(PlatformServiceInterface)
  private recordService = inject(RecordService)

  errorTypes = ErrorType

  @Input() metadataQualityDisplay: boolean
  @ViewChild('userFeedbacks') userFeedbacks: ElementRef<HTMLElement>

  hasThumbnail$ = this.metadataViewFacade.metadata$.pipe(
    map((metadata) => !!metadata?.overviews?.[0]?.url)
  )

  private readonly displayConditions: Record<
    RecordKind,
    Record<string, DisplayCondition>
  > = {
    dataset: {
      download: hasLinks,
      api: hasLinks,
      map: hasLinks,
      data: hasLinks,
    },
    service: {
      capabilities: hasLinks,
    },
    reuse: {
      download: hasLinks,
      api: hasLinks,
    },
  }

  private getDisplayCondition(
    kind: RecordKind,
    section: string
  ): DisplayCondition {
    const kindConfig = this.displayConditions[kind]
    const condition = kindConfig?.[section]

    return condition ?? (() => false)
  }

  apiLinks$ = this.metadataViewFacade.apiLinks$ as Observable<
    DatasetServiceDistribution[]
  >

  kind$ = this.metadataViewFacade.metadata$.pipe(
    map((record) => record?.kind),
    filter((kind) => kind !== undefined)
  )

  displayDownload$ = combineLatest([
    this.metadataViewFacade.downloadLinks$,
    this.kind$,
  ]).pipe(
    map(([links, kind]) => this.getDisplayCondition(kind, 'download')(links))
  )

  displayApi$ = combineLatest([
    this.metadataViewFacade.apiLinks$,
    this.kind$,
  ]).pipe(map(([links, kind]) => this.getDisplayCondition(kind, 'api')(links)))

  displayCapabilities$ = combineLatest([
    this.metadataViewFacade.apiLinks$,
    this.kind$,
  ]).pipe(
    map(([links, kind]) =>
      this.getDisplayCondition(kind, 'capabilities')(links)
    )
  )

  displayMap$ = combineLatest([
    this.metadataViewFacade.mapApiLinks$,
    this.metadataViewFacade.geoDataLinksWithGeometry$,
    this.kind$,
  ]).pipe(
    map(([mapApiLinks, geoDataLinksWithGeometry, kind]) =>
      this.getDisplayCondition(kind, 'map')(
        mapApiLinks,
        geoDataLinksWithGeometry
      )
    ),
    startWith(false)
  )

  displayData$ = combineLatest([
    this.metadataViewFacade.dataLinks$,
    this.metadataViewFacade.geoDataLinks$,
    this.kind$,
  ]).pipe(
    map(([dataLinks, geoDataLinks, kind]) =>
      this.getDisplayCondition(kind, 'data')(dataLinks, geoDataLinks)
    )
  )

  displayStac$ = this.metadataViewFacade.stacLinks$.pipe(
    map((stacLinks) => stacLinks?.length > 0)
  )

  displayOtherLinks$ = this.metadataViewFacade.otherLinks$.pipe(
    map((links) => links?.length > 0)
  )
  displayRelated$ = this.metadataViewFacade.related$.pipe(
    map((records) => !!records?.length)
  )

  displayLinked$ = this.metadataViewFacade.linkedRecords$.pipe(
    map((linkedRecords) => !!linkedRecords?.length)
  )

  displayFeatureCatalog$ = combineLatest([
    this.metadataViewFacade.metadata$,
    this.metadataViewFacade.featureCatalog$,
  ]).pipe(
    map(
      ([metadata, featureCatalog]) =>
        //subscribing to metadata in order to refresh featureCatalog information
        !!featureCatalog?.featureTypes?.length
    )
  )

  displayDatasetHasNoLinkBlock$ = combineLatest([
    this.metadataViewFacade.isMetadataLoading$,
    this.displayDownload$,
    this.displayApi$,
    this.displayOtherLinks$,
  ]).pipe(
    map(
      ([isMetadataLoading, displayDownload, displayApi, displayOtherLinks]) =>
        !isMetadataLoading &&
        !displayDownload &&
        !displayApi &&
        !displayOtherLinks
    )
  )

  organisationName$ = this.metadataViewFacade.metadata$.pipe(
    map((record) => record?.ownerOrganization?.name),
    filter(Boolean)
  )

  metadataUuid$ = this.metadataViewFacade.metadata$.pipe(
    map((record) => record?.uniqueIdentifier),
    filter(Boolean)
  )

  sourceLabel$ = this.metadataViewFacade.metadata$.pipe(
    map((record) => record?.extras?.catalogUuid as string),
    filter((uuid) => !!uuid),
    mergeMap((uuid) => this.sourceService.getSourceLabel(uuid))
  )

  feedbacksAllowed$ = this.platformServiceInterface.getFeedbacksAllowed()

  get isAuthDisabled(): boolean {
    return !this.platformServiceInterface.supportsAuthentication()
  }

  reuseNotificationAllowed$ = this.recordService.reuseNotificationAllowed$

  showEditDeleteReuseButtons$ = this.recordService.showEditDeleteReuseButtons$

  onInfoKeywordClick(keyword: Keyword) {
    this.searchService.updateFilters({ any: keyword.label })
  }

  onOrganizationClick(org: Organization) {
    this.orgsService
      .getFiltersForOrgs([org])
      .subscribe((filters) => this.searchService.updateFilters(filters))
  }

  scrollToQuestions() {
    if (this.userFeedbacks) {
      this.userFeedbacks.nativeElement.scrollIntoView({
        behavior: 'smooth',
      })
    }
  }
}
