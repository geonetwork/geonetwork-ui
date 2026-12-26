import {
  Component,
  OnInit,
  inject,
  ChangeDetectionStrategy,
} from '@angular/core'
import { AsyncPipe } from '@angular/common'
import { Router } from '@angular/router'
import { CatalogRecord } from '@geonetwork-ui/common/domain/model/record'
import {
  ResultsTableContainerComponent,
  SearchFacade,
  SearchService,
} from '@geonetwork-ui/feature/search'
import { PaginationButtonsComponent } from '@geonetwork-ui/ui/layout'

export const allSearchFields = [
  'uuid',
  'resourceTitleObject',
  'createDate',
  'changeDate',
  'userinfo',
  'cl_status',
  'cl_presentationForm',
  'isPublishedToAll',
  'link',
  'owner',
  'resourceType',
  'mainLanguage',
  'otherLanguage',
  'isHarvested',
]
@Component({
  selector: 'md-editor-records-list',
  templateUrl: './records-list.component.html',
  styleUrls: ['./records-list.component.css'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AsyncPipe,
    ResultsTableContainerComponent,
    PaginationButtonsComponent,
  ],
})
export class RecordsListComponent implements OnInit {
  private router = inject(Router)
  searchFacade = inject(SearchFacade)
  private searchService = inject(SearchService)

  isDuplicating = false

  ngOnInit(): void {
    this.searchFacade.setConfigRequestFields(allSearchFields)
    this.searchFacade.setPageSize(15)
  }

  editRecord(record: CatalogRecord) {
    this.router.navigate(['/edit', record.uniqueIdentifier])
  }

  duplicateRecord(record: CatalogRecord) {
    this.isDuplicating = true
    this.router.navigate(['/duplicate', record.uniqueIdentifier])
  }

  goToPage(page: number) {
    this.searchService.setPage(page)
  }
}
