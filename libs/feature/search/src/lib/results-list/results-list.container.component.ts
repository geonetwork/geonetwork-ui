import {
  Component,
  EventEmitter,
  Input,
  OnInit,
  Output,
  inject,
  ChangeDetectionStrategy,
} from '@angular/core'
import { combineLatest, Observable, tap } from 'rxjs'
import { filter, map } from 'rxjs/operators'
import { SearchFacade } from '../state/search.facade'
import { SearchError } from '../state/reducer'
import { ErrorComponent, ErrorType } from '@geonetwork-ui/ui/elements'
import {
  RESULTS_LAYOUT_CONFIG,
  ResultsLayoutConfigItem,
  ResultsLayoutConfigModel,
  ResultsListComponent,
} from '@geonetwork-ui/ui/search'
import {
  RECORD_DATASET_URL_TOKEN,
  RECORD_SERVICE_URL_TOKEN,
  RECORD_REUSE_URL_TOKEN,
} from '../record-url.token'
import { CatalogRecord } from '@geonetwork-ui/common/domain/model/record'
import {
  ButtonComponent,
  ViewportIntersectorComponent,
} from '@geonetwork-ui/ui/inputs'
import { SpinningLoaderComponent } from '@geonetwork-ui/ui/widgets'
import { FavoriteStarComponent } from '../favorites/favorite-star/favorite-star.component'
import { CommonModule } from '@angular/common'
import { TranslateDirective } from '@ngx-translate/core'

export type ResultsListShowMoreStrategy = 'auto' | 'button' | 'none'

@Component({
  selector: 'gn-ui-results-list-container',
  templateUrl: './results-list.container.component.html',
  styleUrls: ['./results-list.container.component.css'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ResultsListComponent,
    ButtonComponent,
    ViewportIntersectorComponent,
    SpinningLoaderComponent,
    ErrorComponent,
    FavoriteStarComponent,
    TranslateDirective,
  ],
})
export class ResultsListContainerComponent implements OnInit {
  facade = inject(SearchFacade)
  private resultsLayoutConfig = inject<ResultsLayoutConfigModel>(
    RESULTS_LAYOUT_CONFIG
  )
  private recordDatasetUrlTemplate = inject(RECORD_DATASET_URL_TOKEN, {
    optional: true,
  })
  private recordServiceUrlTemplate = inject(RECORD_SERVICE_URL_TOKEN, {
    optional: true,
  })
  private recordReuseUrlTemplate = inject(RECORD_REUSE_URL_TOKEN, {
    optional: true,
  })

  @Input() metadataQualityDisplay: boolean
  @Input() layout: string
  @Input() showMore: ResultsListShowMoreStrategy = 'auto'
  @Output() mdSelect = new EventEmitter<CatalogRecord>()

  layoutConfig$: Observable<ResultsLayoutConfigItem>

  error$: Observable<SearchError>
  errorCode$: Observable<number>
  errorMessage$: Observable<string>
  pipelineForQualityScoreActivated: Observable<boolean>
  allowShowMore$: Observable<boolean>

  errorTypes = ErrorType
  recordUrlGetter = this.getRecordUrl.bind(this)

  ngOnInit(): void {
    this.layoutConfig$ = this.facade.layout$.pipe(
      map((layout) => this.resultsLayoutConfig[layout as string])
    )

    if (this.layout) {
      this.facade.setResultsLayout(this.layout)
    }

    this.pipelineForQualityScoreActivated = this.facade.results$.pipe(
      tap((records) => {
        if (records?.length > 0 && !records[0].extras?.qualityScore) {
          console.warn(
            'It looks like the metadata quality indicator is not available on these records, probably due to a missing indexing pipeline'
          )
        }
      }),
      map((records) => !!records[0]?.extras!.qualityScore)
    )

    this.error$ = this.facade.error$
    this.errorCode$ = this.error$.pipe(
      filter((error) => error !== null),
      map((error) => error.code)
    )
    this.errorMessage$ = this.error$.pipe(
      filter((error) => error !== null),
      map((error) => error.message)
    )
    this.allowShowMore$ = combineLatest([
      this.facade.isLoading$,
      this.facade.currentPage$,
      this.facade.totalPages$,
    ]).pipe(
      map(
        ([loading, currentPage, totalPages]) =>
          !loading && currentPage < totalPages
      )
    )
  }

  onMetadataSelection(metadata: CatalogRecord): void {
    this.mdSelect.emit(metadata)
  }

  onShowMore() {
    this.facade.scroll()
  }

  getRecordUrl(metadata: CatalogRecord) {
    const tokenMap = {
      dataset: this.recordDatasetUrlTemplate,
      service: this.recordServiceUrlTemplate,
      reuse: this.recordReuseUrlTemplate,
    }
    if (
      !this.recordDatasetUrlTemplate &&
      !this.recordServiceUrlTemplate &&
      !this.recordReuseUrlTemplate
    )
      return null
    const urlKind = tokenMap[metadata.kind]
    return urlKind!.replace('${uuid}', metadata.uniqueIdentifier)
  }
}
