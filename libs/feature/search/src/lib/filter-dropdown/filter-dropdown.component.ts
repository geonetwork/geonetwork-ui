import {
  ChangeDetectionStrategy,
  Component,
  InjectionToken,
  Input,
  OnInit,
  ViewChild,
  inject,
} from '@angular/core'
import {
  Choice,
  DateRangeDropdownComponent,
  DropdownMultiselectComponent,
  SpatialExtentDropdownComponent,
  SpatialExtentDropdownError,
} from '@geonetwork-ui/ui/inputs'
import { Observable, of, ReplaySubject, switchMap } from 'rxjs'
import { catchError, filter, map, startWith, take } from 'rxjs/operators'
import { SearchFacade } from '../state/search.facade'
import { SearchService } from '../utils/service/search.service'
import { FieldsService } from '../utils/service/fields.service'
import {
  FieldAvailableValue,
  FieldType,
  FieldValue,
} from '../utils/service/fields'
import { DateRange } from '@geonetwork-ui/api/repository'
import { CommonModule } from '@angular/common'
import { BoundingBox } from '@geonetwork-ui/util/shared'
import { NotificationsService } from '@geonetwork-ui/feature/notifications'
import { TranslatePipe, TranslateService } from '@ngx-translate/core'
import { marker } from '@biesbjerg/ngx-translate-extract-marker'
import {
  LocationBbox,
  LocationSearchComponent,
} from '../location-search/location-search.component'

marker('search.filters.spatialExtent.searchLocation')

// in MB, null means no limit
export const SPATIAL_EXTENT_MAX_FILE_SIZE = new InjectionToken<number | null>(
  'spatialExtentMaxFileSize',
  { factory: () => null }
)

@Component({
  selector: 'gn-ui-filter-dropdown',
  templateUrl: './filter-dropdown.component.html',
  styleUrls: ['./filter-dropdown.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    CommonModule,
    DateRangeDropdownComponent,
    DropdownMultiselectComponent,
    SpatialExtentDropdownComponent,
    LocationSearchComponent,
    TranslatePipe,
  ],
})
export class FilterDropdownComponent implements OnInit {
  private searchFacade = inject(SearchFacade)
  private searchService = inject(SearchService)
  private fieldsService = inject(FieldsService)
  private notificationsService = inject(NotificationsService)
  private translateService = inject(TranslateService)

  @Input() fieldName: string
  @Input() title: string

  @ViewChild(SpatialExtentDropdownComponent)
  spatialExtentDropdown: SpatialExtentDropdownComponent

  spatialExtentMaxFileSize = inject(SPATIAL_EXTENT_MAX_FILE_SIZE)

  fieldType: FieldType
  private choicesRequested$ = new ReplaySubject<void>(1)
  choices$: Observable<Choice[]>
  selected$ = this.searchFacade.searchFilters$.pipe(
    switchMap((filters) =>
      this.fieldsService.readFieldValuesFromFilters(filters)
    ),
    map((fieldValues) => fieldValues[this.fieldName] as FieldValue[]),
    filter((selected) => !!selected),
    startWith([]),
    catchError(() => of([]))
  )

  selectedDateRange$ = this.selected$.pipe(
    map((selected) => (Array.isArray(selected) ? {} : (selected as DateRange)))
  ) as Observable<DateRange>

  selectedBoundingBox$ = this.selected$.pipe(
    map((selected) =>
      Array.isArray(selected) && selected.length > 0
        ? (selected as BoundingBox)
        : null
    )
  ) as Observable<BoundingBox | null>

  onSelectedValues(values: unknown[]) {
    this.fieldsService
      .buildFiltersFromFieldValues({ [this.fieldName]: values as FieldValue[] })
      .subscribe((filters) => this.searchService.updateFilters(filters))
  }

  private spatialExtentErrorNotificationId: number | null = null

  onBboxChange(bbox: BoundingBox | null) {
    this.fieldsService
      .buildFiltersFromFieldValues({
        [this.fieldName]: bbox as BoundingBox,
      })
      .subscribe((filters) => this.searchService.updateFilters(filters))
    this.clearSpatialExtentErrorNotification()
  }

  onLocationSelected({ bbox, label }: LocationBbox) {
    this.spatialExtentDropdown.setLocationBbox(bbox, label)
  }

  onSpatialExtentError(error: SpatialExtentDropdownError) {
    this.clearSpatialExtentErrorNotification()
    this.spatialExtentErrorNotificationId =
      this.notificationsService.showNotification({
        type: 'error',
        title: this.translateService.instant(
          'search.filters.spatialExtent.error.title'
        ),
        text: this.translateService.instant(error.key, error.params),
      })
  }

  private clearSpatialExtentErrorNotification() {
    if (this.spatialExtentErrorNotificationId === null) return
    this.notificationsService.removeNotificationById(
      this.spatialExtentErrorNotificationId
    )
    this.spatialExtentErrorNotificationId = null
  }

  ngOnInit() {
    this.fieldType = this.fieldsService.getFieldType(this.fieldName)
    this.choices$ = this.choicesRequested$.pipe(
      take(1),
      switchMap(() => this.fieldsService.getAvailableValues(this.fieldName)),
      startWith([] as FieldAvailableValue[]),
      map((values) =>
        (values as FieldAvailableValue[]).map((v) => ({
          ...v,
          value: v.value.toString(), // converting to string for the dropdown
        }))
      ),
      catchError(() => of([]))
    )
  }

  loadChoices() {
    this.choicesRequested$.next()
  }

  onDateRangeChange(dateRange: DateRange) {
    this.fieldsService
      .buildFiltersFromFieldValues({
        [this.fieldName]: dateRange,
      })
      .subscribe((filters) => this.searchService.updateFilters(filters))
  }
}
