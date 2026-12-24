import { NO_ERRORS_SCHEMA } from '@angular/core'
import {
  ComponentFixture,
  fakeAsync,
  TestBed,
  tick,
} from '@angular/core/testing'
import { By } from '@angular/platform-browser'
import { BehaviorSubject, EMPTY, of, throwError } from 'rxjs'
import { SearchFacade } from '../state/search.facade'
import { FieldsService } from '../utils/service/fields.service'
import { FieldType } from '../utils/service/fields'
import { SearchService } from '../utils/service/search.service'
import { FilterDropdownComponent } from './filter-dropdown.component'
import {
  DateRangeDropdownComponent,
  DropdownMultiselectComponent,
  SpatialExtentDropdownComponent,
} from '@geonetwork-ui/ui/inputs'
import { NotificationsService } from '@geonetwork-ui/feature/notifications'
import { provideI18n } from '@geonetwork-ui/util/i18n'
import { BoundingBox } from '@geonetwork-ui/util/shared'
import { MockProvider } from 'ng-mocks'

class SearchFacadeMock {
  searchFilters$ = new BehaviorSubject<any>({})
}
class SearchServiceMock {
  updateFilters = jest.fn()
}

class FieldsServiceMock {
  getAvailableValues = jest.fn(() => EMPTY)
  buildFiltersFromFieldValues = jest.fn((fieldValues) =>
    of({
      'converted from values': fieldValues,
    })
  )
  readFieldValuesFromFilters = jest.fn((filters) =>
    of(
      Object.keys(filters).reduce(
        (prev, curr) => ({
          ...prev,
          [curr]: ['converted from filters', filters[curr]],
        }),
        {}
      )
    )
  )
  getFieldType = jest.fn(() => 'values')
}

describe('FilterDropdownComponent', () => {
  let facade: SearchFacadeMock
  let component: FilterDropdownComponent
  let dropdown: DropdownMultiselectComponent
  let dateRangeDropdown: DateRangeDropdownComponent
  let spatialExtentDropdown: SpatialExtentDropdownComponent
  let searchService: SearchService
  let fieldsService: FieldsService
  let fixture: ComponentFixture<FilterDropdownComponent>

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        FilterDropdownComponent,
        DropdownMultiselectComponent,
        DateRangeDropdownComponent,
        SpatialExtentDropdownComponent,
      ],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        provideI18n(),
        {
          provide: SearchFacade,
          useClass: SearchFacadeMock,
        },
        {
          provide: SearchService,
          useClass: SearchServiceMock,
        },
        {
          provide: FieldsService,
          useClass: FieldsServiceMock,
        },
        MockProvider(NotificationsService),
      ],
    }).compileComponents()

    facade = TestBed.inject(SearchFacade) as any
    searchService = TestBed.inject(SearchService)
    fieldsService = TestBed.inject(FieldsService)
    createComponent('Org', 'values')
  })

  function createComponent(fieldName: string, fieldType: FieldType) {
    fieldsService.getFieldType = () => fieldType
    fixture?.destroy()
    fixture = TestBed.createComponent(FilterDropdownComponent)
    component = fixture.componentInstance
    fixture.componentRef.setInput('fieldName', fieldName)
    fixture.detectChanges()
    dropdown = fixture.debugElement.query(
      By.directive(DropdownMultiselectComponent)
    )?.componentInstance
  }

  function reachDropdown(eventName = 'pointerenter') {
    fixture.debugElement
      .query(By.directive(DropdownMultiselectComponent))
      .nativeElement.dispatchEvent(new Event(eventName, { bubbles: true }))
  }

  it('should create', () => {
    expect(component).toBeTruthy()
  })

  describe('displays dropdown component based on fieldtype', () => {
    it('displays dropdown-multiselect for fields of type values', () => {
      expect(
        fixture.debugElement.query(By.directive(DropdownMultiselectComponent))
      ).toBeTruthy()
      expect(
        fixture.debugElement.query(By.directive(DateRangeDropdownComponent))
      ).toBeFalsy()
    })
    it('displays daterange-dropdown for fields of type dateRange', () => {
      createComponent('Org', 'dateRange')
      expect(
        fixture.debugElement.query(By.directive(DropdownMultiselectComponent))
      ).toBeFalsy()
      expect(
        fixture.debugElement.query(By.directive(DateRangeDropdownComponent))
      ).toBeTruthy()
    })
    it('displays spatial-extent-dropdown for fields of type spatialExtent', () => {
      createComponent('Org', 'spatialExtent')
      expect(
        fixture.debugElement.query(By.directive(DropdownMultiselectComponent))
      ).toBeFalsy()
      expect(
        fixture.debugElement.query(By.directive(DateRangeDropdownComponent))
      ).toBeFalsy()
      expect(
        fixture.debugElement.query(By.directive(SpatialExtentDropdownComponent))
      ).toBeTruthy()
    })
  })

  describe('#spatial-extent-dropdown', () => {
    it('applies a selected location', () => {
      createComponent('spatialExtent', 'spatialExtent')
      spatialExtentDropdown = fixture.debugElement.query(
        By.directive(SpatialExtentDropdownComponent)
      ).componentInstance

      component.onLocationSelected({ bbox: [1, 2, 3, 4], label: 'Paris, 75' })

      expect(spatialExtentDropdown.locationName).toBe('Paris, 75')
      expect(searchService.updateFilters).toHaveBeenCalledWith({
        'converted from values': { spatialExtent: [1, 2, 3, 4] },
      })
    })
  })

  describe('#dropdown-multiselect', () => {
    it('provides selected values initially', () => {
      fixture.detectChanges()
      expect(dropdown.selected).toEqual([])
    })

    describe('when selected values change', () => {
      const values = ['org1', 'org2', 34]
      beforeEach(fakeAsync(() => {
        dropdown.selectValues.emit(values)
        tick()
      }))
      it('converts values to filters', () => {
        expect(fieldsService.buildFiltersFromFieldValues).toHaveBeenCalledWith({
          Org: values,
        })
      })
      it('calls updateSearch on the search service', () => {
        expect(searchService.updateFilters).toHaveBeenCalledWith({
          'converted from values': {
            Org: values,
          },
        })
      })
    })

    describe('available choices', () => {
      describe('before the user reaches the dropdown', () => {
        it('does not read available values', () => {
          expect(fieldsService.getAvailableValues).not.toHaveBeenCalled()
          expect(dropdown.choices).toEqual([])
        })
      })
      describe.each(['pointerenter', 'focusin'])('on %s', (eventName) => {
        beforeEach(() => {
          reachDropdown(eventName)
          reachDropdown(eventName)
        })
        it('reads available values once', () => {
          expect(fieldsService.getAvailableValues).toHaveBeenCalledTimes(1)
          expect(fieldsService.getAvailableValues).toHaveBeenCalledWith('Org')
        })
      })
      describe('when there are available values', () => {
        const values = [
          { label: 'First Org (4)', value: 'First Org' },
          { label: 'Second Org (2)', value: 'Second Org' },
          { label: 'Third Org (1)', value: 'Third Org' },
        ]
        beforeEach(() => {
          fieldsService.getAvailableValues = () => of(values)
          createComponent('Org', 'values')
          reachDropdown()
          fixture.detectChanges()
        })
        it('reads choices from the search response', () => {
          expect(dropdown.choices).toEqual(values)
        })
      })
      describe('no available values', () => {
        beforeEach(() => {
          fieldsService.getAvailableValues = () => of([])
          createComponent('Org', 'values')
          reachDropdown()
          fixture.detectChanges()
        })
        it('uses an empty array', () => {
          expect(dropdown.choices).toEqual([])
        })
      })
      describe('available values are numerical', () => {
        const values = [
          { label: '1 (4)', value: 1 },
          { label: '2 (2)', value: 2 },
          { label: '3 (1)', value: 3 },
        ]
        beforeEach(() => {
          fieldsService.getAvailableValues = () => of(values)
          createComponent('Org', 'values')
          reachDropdown()
          fixture.detectChanges()
        })
        it('converts values to string', () => {
          expect(dropdown.choices).toEqual([
            { label: '1 (4)', value: '1' },
            { label: '2 (2)', value: '2' },
            { label: '3 (1)', value: '3' },
          ])
        })
      })
    })

    describe('selected values', () => {
      const filters = {
        Org: 'bla',
      }
      beforeEach(() => {
        facade.searchFilters$.next(filters)
        fixture.detectChanges()
      })
      it('converts filters to values', () => {
        expect(fieldsService.readFieldValuesFromFilters).toHaveBeenCalledWith(
          filters
        )
      })
      it('shows selected values in the dropdown', () => {
        expect(dropdown.selected).toEqual(['converted from filters', 'bla'])
      })
    })

    describe('field is unsupported', () => {
      beforeEach(() => {
        fieldsService.getAvailableValues = () =>
          throwError(() => new Error('blah'))
        fieldsService.readFieldValuesFromFilters = () => {
          throw new Error('blah')
        }
        fieldsService.buildFiltersFromFieldValues = () => {
          throw new Error('blah')
        }
        createComponent('Org', 'values')
        reachDropdown()
        fixture.detectChanges()
      })
      it('still gives an array for choices', () => {
        expect(dropdown.choices).toEqual([])
      })
      it('still gives an array for selected', () => {
        expect(dropdown.selected).toEqual([])
      })
    })
  })

  describe('#daterange-dropdown', () => {
    const start = new Date('2021-01-01')
    const end = new Date('2021-01-02')

    beforeEach(() => {
      createComponent('someDateField', 'dateRange')
      dateRangeDropdown = fixture.debugElement.query(
        By.directive(DateRangeDropdownComponent)
      ).componentInstance
    })
    it('hands the range read from the filters to the dropdown', () => {
      fieldsService.readFieldValuesFromFilters = () =>
        of({ someDateField: { start, end } }) as any
      facade.searchFilters$.next({ someDateField: 'anything' })
      fixture.detectChanges()
      expect(dateRangeDropdown.dateRange).toEqual({ start, end })
    })
    it('calls buildFiltersFromFieldValues with the emitted range', () => {
      dateRangeDropdown.dateRangeChange.emit({ start, end })
      expect(fieldsService.buildFiltersFromFieldValues).toHaveBeenCalledWith({
        someDateField: { start, end },
      })
    })
    it('calls updateSearch on the search service', () => {
      dateRangeDropdown.dateRangeChange.emit({ start, end })
      expect(searchService.updateFilters).toHaveBeenCalledWith({
        'converted from values': {
          someDateField: { start, end },
        },
      })
    })
    it('applies an open interval with only a start date', () => {
      dateRangeDropdown.dateRangeChange.emit({ start })
      expect(fieldsService.buildFiltersFromFieldValues).toHaveBeenCalledWith({
        someDateField: { start },
      })
      expect(searchService.updateFilters).toHaveBeenCalledWith({
        'converted from values': {
          someDateField: { start },
        },
      })
    })
    it('applies an open interval with only an end date', () => {
      dateRangeDropdown.dateRangeChange.emit({ end })
      expect(fieldsService.buildFiltersFromFieldValues).toHaveBeenCalledWith({
        someDateField: { end },
      })
      expect(searchService.updateFilters).toHaveBeenCalledWith({
        'converted from values': {
          someDateField: { end },
        },
      })
    })
    it('removes the filter when the range is cleared', () => {
      dateRangeDropdown.dateRangeChange.emit({})
      expect(searchService.updateFilters).toHaveBeenCalledWith({
        'converted from values': {
          someDateField: {},
        },
      })
    })
  })

  describe('#spatial-extent-dropdown', () => {
    const bbox: BoundingBox = [1, 2, 3, 4]

    beforeEach(() => {
      createComponent('someGeometryField', 'spatialExtent')
      spatialExtentDropdown = fixture.debugElement.query(
        By.directive(SpatialExtentDropdownComponent)
      ).componentInstance
    })

    describe('initial bounding box', () => {
      it('hands no bounding box to the dropdown initially', () => {
        expect(spatialExtentDropdown.bbox).toBeNull()
      })
      it('hands the bounding box read from the filters to the dropdown', () => {
        fieldsService.readFieldValuesFromFilters = () =>
          of({ someGeometryField: bbox }) as any
        facade.searchFilters$.next({ someGeometryField: 'anything' })
        fixture.detectChanges()
        expect(spatialExtentDropdown.bbox).toEqual(bbox)
      })
      it('hands no bounding box when the field value is an empty array', () => {
        fieldsService.readFieldValuesFromFilters = () =>
          of({ someGeometryField: [] }) as any
        facade.searchFilters$.next({ someGeometryField: 'anything' })
        fixture.detectChanges()
        expect(spatialExtentDropdown.bbox).toBeNull()
      })
      it('hands no bounding box when the field value is not an array', () => {
        fieldsService.readFieldValuesFromFilters = () =>
          of({ someGeometryField: { start: new Date() } }) as any
        facade.searchFilters$.next({ someGeometryField: 'anything' })
        fixture.detectChanges()
        expect(spatialExtentDropdown.bbox).toBeNull()
      })
    })

    describe('when a bounding box is emitted', () => {
      beforeEach(fakeAsync(() => {
        spatialExtentDropdown.bboxChange.emit(bbox)
        tick()
      }))
      it('converts the bounding box to filters', () => {
        expect(fieldsService.buildFiltersFromFieldValues).toHaveBeenCalledWith({
          someGeometryField: bbox,
        })
      })
      it('calls updateFilters on the search service', () => {
        expect(searchService.updateFilters).toHaveBeenCalledWith({
          'converted from values': {
            someGeometryField: bbox,
          },
        })
      })
    })

    describe('when the bounding box is cleared', () => {
      beforeEach(fakeAsync(() => {
        spatialExtentDropdown.bboxChange.emit(null)
        tick()
      }))
      it('removes the filter', () => {
        expect(fieldsService.buildFiltersFromFieldValues).toHaveBeenCalledWith({
          someGeometryField: null,
        })
        expect(searchService.updateFilters).toHaveBeenCalledWith({
          'converted from values': {
            someGeometryField: null,
          },
        })
      })
    })
  })
})
