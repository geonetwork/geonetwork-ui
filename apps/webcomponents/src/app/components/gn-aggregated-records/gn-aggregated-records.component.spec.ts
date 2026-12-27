import { ComponentFixture, TestBed } from '@angular/core/testing'
import { By } from '@angular/platform-browser'
import { MockComponents, MockProvider, MockProviders } from 'ng-mocks'
import {
  RecordsMetricsComponent,
  ResultsListContainerComponent,
  SearchFacade,
} from '@geonetwork-ui/feature/search'
import { SearchApiService } from '@geonetwork-ui/data-access/gn4'
import { RecordsRepositoryInterface } from '@geonetwork-ui/common/domain/repository/records-repository.interface'
import { LinkClassifierService } from '@geonetwork-ui/util/shared'
import { ButtonComponent } from '@geonetwork-ui/ui/inputs'
import { provideI18n } from '@geonetwork-ui/util/i18n'
import { TranslateDirective } from '@ngx-translate/core'
import { GnAggregatedRecordsComponent } from './gn-aggregated-records.component'

describe('GnAggregatedRecordsComponent', () => {
  let fixture: ComponentFixture<GnAggregatedRecordsComponent>
  let facade: SearchFacade

  const metrics = () =>
    fixture.debugElement.query(By.directive(RecordsMetricsComponent))
  const results = () =>
    fixture.debugElement.query(By.directive(ResultsListContainerComponent))

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [
        GnAggregatedRecordsComponent,
        MockComponents(
          RecordsMetricsComponent,
          ResultsListContainerComponent,
          ButtonComponent
        ),
      ],
      imports: [TranslateDirective],
      providers: [
        provideI18n(),
        MockProviders(
          SearchApiService,
          RecordsRepositoryInterface,
          LinkClassifierService
        ),
      ],
    })
    TestBed.overrideProvider(SearchFacade, MockProvider(SearchFacade))
    fixture = TestBed.createComponent(GnAggregatedRecordsComponent)
    fixture.componentRef.setInput('apiUrl', null)
    fixture.componentRef.setInput('aggregationField', 'tag.default')
    fixture.detectChanges()
    facade = fixture.componentInstance.facade
    jest.spyOn(facade, 'updateFilters')
  })

  it('shows the values of the field first', () => {
    expect(metrics().componentInstance.field).toBe('tag.default')
    expect(metrics().parent.classes['hidden']).toBeFalsy()
    expect(results()).toBeNull()
  })

  it('shows the matching records when a value is clicked', () => {
    metrics().componentInstance.metricSelect.emit({ term: 'forest', count: 3 })
    fixture.detectChanges()

    expect(facade.updateFilters).toHaveBeenCalledWith({
      'tag.default': { forest: true },
    })
    expect(metrics().parent.classes['hidden']).toBe(true)
    expect(results().componentInstance.layout).toBe('CARD')
  })

  it('shows the values again when going back', () => {
    metrics().componentInstance.metricSelect.emit({ term: 'forest', count: 3 })
    fixture.detectChanges()
    fixture.debugElement
      .query(By.directive(ButtonComponent))
      .componentInstance.buttonClick.emit()
    fixture.detectChanges()

    expect(metrics().parent.classes['hidden']).toBeFalsy()
    expect(results()).toBeNull()
  })
})
