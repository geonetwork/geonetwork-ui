import { ComponentFixture, TestBed } from '@angular/core/testing'
import { RouterFacade } from '@geonetwork-ui/feature/router'
import { FieldsService, SearchFacade } from '@geonetwork-ui/feature/search'
import { BehaviorSubject, firstValueFrom, of } from 'rxjs'
import { barbieUserFixture } from '@geonetwork-ui/common/fixtures'
import { ActivatedRoute } from '@angular/router'
import { AllRecordsComponent } from './all-records.component'
import { PlatformServiceInterface } from '@geonetwork-ui/common/domain/platform.service.interface'
import { MockBuilder, MockInstance, MockProviders } from 'ng-mocks'
import { EditorRouterService } from '../../router.service'
import { provideI18n } from '@geonetwork-ui/util/i18n'

describe('AllRecordsComponent', () => {
  MockInstance.scope()

  const searchFilters = new BehaviorSubject({
    any: 'hello world',
    owner: {},
  })

  let component: AllRecordsComponent
  let fixture: ComponentFixture<AllRecordsComponent>

  let searchFacade: SearchFacade
  let platformService: PlatformServiceInterface
  let fieldsService: FieldsService

  beforeEach(() => {
    return MockBuilder(AllRecordsComponent)
  })

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideI18n(),
        MockProviders(
          FieldsService,
          SearchFacade,
          PlatformServiceInterface,
          EditorRouterService,
          ActivatedRoute,
          RouterFacade
        ),
      ],
    })

    MockInstance(
      SearchFacade,
      'searchFilters$',
      jest.fn(),
      'get'
    ).mockReturnValue(searchFilters)

    MockInstance(
      RouterFacade,
      'searchParams$',
      jest.fn(),
      'get'
    ).mockReturnValue(of({ q: ['hello world'], _page: '2' }))

    MockInstance(ActivatedRoute, 'snapshot', jest.fn(), 'get').mockReturnValue({
      paramMap: new Map([['paramId', 'paramValue']]),
      queryParams: new Map([['paramId', 'paramValue']]),
    })

    fixture = TestBed.createComponent(AllRecordsComponent)

    searchFacade = TestBed.inject(SearchFacade)
    platformService = TestBed.inject(PlatformServiceInterface)
    fieldsService = TestBed.inject(FieldsService)

    platformService.getMe = jest.fn(
      () => new BehaviorSubject(barbieUserFixture())
    )

    fieldsService.buildFiltersFromFieldValues = jest.fn((fieldValues) =>
      of(
        Object.keys(fieldValues).reduce(
          (_, curr) => ({
            [curr]: fieldValues[curr],
          }),
          {}
        )
      )
    )

    searchFacade.resetSearch = jest.fn(() => this)
    searchFacade.updateFilters = jest.fn(() => searchFacade)
    searchFacade.paginate = jest.fn(() => searchFacade)
    searchFacade.setFilters = jest.fn(() => this)
    searchFacade.setSortBy = jest.fn(() => this)
    searchFacade.setPageSize = jest.fn(() => this)
    searchFacade.setConfigRequestFields = jest.fn(() => this)

    component = fixture.componentInstance

    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })

  it('should map search filters to searchText$', (done) => {
    component.searchText$.subscribe((text) => {
      expect(text).toBe('hello world')
      done()
    })
  })

  it('takes the text and the page of the URL', () => {
    expect(searchFacade.updateFilters).toHaveBeenCalledWith({
      any: 'hello world',
    })
    expect(searchFacade.paginate).toHaveBeenCalledWith(2)
  })

  describe('when updating the search filters', () => {
    beforeEach(() => {
      searchFilters.next({ any: 'new search', owner: { 1: true } })
    })

    it('updates the search text', async () => {
      const searchText = await firstValueFrom(component.searchText$)
      expect(searchText).toBe('new search')
    })
  })

  describe('when destroying the component', () => {
    beforeEach(() => {
      component.ngOnDestroy()
    })

    it('resets the search filters', () => {
      expect(searchFacade.updateFilters).toHaveBeenCalledWith({ any: '' })
    })
  })
})
