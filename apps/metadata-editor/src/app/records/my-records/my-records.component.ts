import {
  Component,
  inject,
  OnInit,
  ChangeDetectionStrategy,
} from '@angular/core'
import { CommonModule } from '@angular/common'
import { TranslateDirective } from '@ngx-translate/core'
import { switchMap } from 'rxjs/operators'
import { RecordsListComponent } from '../records-list.component'
import {
  FeatureSearchModule,
  FieldsService,
  FILTER_SUMMARY_IGNORE_LIST,
  SearchFacade,
} from '@geonetwork-ui/feature/search'
import { PlatformServiceInterface } from '@geonetwork-ui/common/domain/platform.service.interface'
import { RecordsCountComponent } from '../records-count/records-count.component'
import { SearchFiltersComponent } from '../../dashboard/search-filters/search-filters.component'
import { provideNgIconsConfig } from '@ng-icons/core'
import { NewRecordBarComponent } from '../new-record-bar/new-record-bar.component'

const FILTER_OWNER = 'owner'

@Component({
  selector: 'md-editor-my-records',
  templateUrl: './my-records.component.html',
  styleUrls: ['./my-records.component.css'],
  standalone: true,
  imports: [
    CommonModule,
    TranslateDirective,
    RecordsListComponent,
    RecordsCountComponent,
    FeatureSearchModule,
    SearchFiltersComponent,
    NewRecordBarComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    provideNgIconsConfig({
      size: '1.5rem',
    }),
    { provide: FILTER_SUMMARY_IGNORE_LIST, useValue: [FILTER_OWNER] },
  ],
})
export class MyRecordsComponent implements OnInit {
  protected searchFacade = inject(SearchFacade)
  private platformService = inject(PlatformServiceInterface)
  private fieldsService = inject(FieldsService)
  searchFields = ['changeDate', 'recordKind']

  ngOnInit() {
    this.searchFacade.resetSearch()

    this.platformService
      .getMe()
      .pipe(
        switchMap((user) =>
          this.fieldsService.buildFiltersFromFieldValues({
            [FILTER_OWNER]: user!.id,
          })
        )
      )
      .subscribe((filters) => {
        this.searchFacade.updateFilters(filters)
      })
  }
}
