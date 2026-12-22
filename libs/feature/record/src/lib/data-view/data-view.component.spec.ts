import {
  ComponentFixture,
  fakeAsync,
  flushMicrotasks,
  TestBed,
} from '@angular/core/testing'
import { By } from '@angular/platform-browser'
import {
  BehaviorSubject,
  map,
  Observable,
  startWith,
  Subject,
  switchMap,
} from 'rxjs'
import { MdViewFacade } from '../state'
import { DataViewComponent } from './data-view.component'
import {
  someDataLinksFixture,
  someGeoDatalinksFixture,
} from '@geonetwork-ui/common/fixtures'
import { MockBuilder } from 'ng-mocks'
import { DropdownSelectorComponent } from '@geonetwork-ui/ui/inputs'
import {
  ChartViewComponent,
  TableViewComponent,
} from '@geonetwork-ui/feature/dataviz'
import { provideI18n } from '@geonetwork-ui/util/i18n'
import { getLinkId } from '@geonetwork-ui/util/shared'
import { PopupAlertComponent } from '@geonetwork-ui/ui/widgets'
import { MdViewService } from '../service/mdview.service'

class MdViewFacadeMock {
  isHighUpdateFrequency$ = new Subject()
  dataLinks$ = new Subject()
  geoDataLinks$ = new Subject()
  chartConfig$ = new BehaviorSubject(null)
  setChartConfig = jest.fn()
}

class MdViewServiceMock {
  exceeds$ = new BehaviorSubject(false)
  count$: Observable<boolean> = null
  checkMaxFeatureCount$ = jest.fn((link$: Observable<unknown>) =>
    link$.pipe(
      switchMap((link) => {
        const result$ = (this.count$ ?? this.exceeds$).pipe(
          map((exceedsLimit) => ({ link, exceedsLimit }))
        )
        return this.count$ ? result$.pipe(startWith(null)) : result$
      })
    )
  )
}

const chartConfigMock = {
  aggregation: 'sum',
  xProperty: 'anneeappro',
  yProperty: 'nbre_com',
  chartType: 'bar',
}

describe('DataViewComponent', () => {
  let component: DataViewComponent
  let fixture: ComponentFixture<DataViewComponent>
  let facade
  let dropdownComponent: DropdownSelectorComponent
  let tableViewComponent: TableViewComponent
  let chartViewComponent: ChartViewComponent

  beforeEach(() => MockBuilder(DataViewComponent))

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        {
          provide: MdViewFacade,
          useClass: MdViewFacadeMock,
        },
        {
          provide: MdViewService,
          useClass: MdViewServiceMock,
        },
        provideI18n(),
      ],
    }).compileComponents()
    facade = TestBed.inject(MdViewFacade)
  })

  beforeEach(() => {
    fixture = TestBed.createComponent(DataViewComponent)
    component = fixture.componentInstance
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })

  describe('initial state in table mode', () => {
    beforeEach(fakeAsync(() => {
      component.mode = 'table'
      fixture.detectChanges()
      facade.dataLinks$.next(someDataLinksFixture())
      facade.geoDataLinks$.next(someGeoDatalinksFixture())
      flushMicrotasks()
      fixture.detectChanges()

      dropdownComponent = fixture.debugElement.query(
        By.directive(DropdownSelectorComponent)
      ).componentInstance
      tableViewComponent = fixture.debugElement.query(
        By.directive(TableViewComponent)
      ).componentInstance
    }))

    describe('when component is rendered', () => {
      describe('Selected view is table or chart', () => {
        it('shows the dropdown with the same number of entries', () => {
          expect(dropdownComponent.choices).toEqual([
            {
              label: 'CSV file (csv)',
              value: getLinkId(someDataLinksFixture()[1]),
            },
            {
              label: 'Data in XLS format (excel)',
              value: getLinkId(someDataLinksFixture()[0]),
            },
            {
              label: 'Geojson file (geojson)',
              value: getLinkId(someGeoDatalinksFixture()[0]),
            },
            {
              label: 'Service WFS (WFS)',
              value: getLinkId(someGeoDatalinksFixture()[1]),
            },
          ])
        })
        it('no config - displays the first link of the table', () => {
          expect(tableViewComponent.link).toEqual(someDataLinksFixture()[1])
        })
        it('config - displays the config link and selects the right option for the table', () => {
          component.datavizConfig = {
            view: 'table',
            source: someDataLinksFixture()[0],
          }
          fixture.detectChanges()
          expect(tableViewComponent.link).toEqual(
            component.linkMap.get(getLinkId(someDataLinksFixture()[0]))
          )
          expect(dropdownComponent.selected).toEqual(
            getLinkId(someDataLinksFixture()[0])
          )
        })
        it('config - sets the chartConfig for chart view', () => {
          component.mode = 'chart'
          component.datavizConfig = {
            view: 'chart',
            source: someDataLinksFixture()[0],
            chartConfig: chartConfigMock,
          }
          fixture.detectChanges()
          expect(component._chartConfig).toEqual(chartConfigMock)
        })
        it('config for another view - keeps displaying the first link', () => {
          component.datavizConfig = {
            view: 'map',
            source: someGeoDatalinksFixture()[0],
          }
          fixture.detectChanges()
          expect(tableViewComponent.link).toEqual(someDataLinksFixture()[1])
        })
        it('no config yet - keeps displaying the first link', () => {
          component.datavizConfig = null
          fixture.detectChanges()
          expect(tableViewComponent.link).toEqual(someDataLinksFixture()[1])
        })
      })
    })

    describe('when switching data link', () => {
      beforeEach(fakeAsync(() => {
        dropdownComponent.selectValue.emit(
          getLinkId(someGeoDatalinksFixture()[1])
        )
        flushMicrotasks()
        fixture.detectChanges()
      }))
      it('displays link in the table', () => {
        expect(tableViewComponent.link).toEqual(
          component.linkMap.get(getLinkId(someGeoDatalinksFixture()[1]))
        )
      })
    })
  })

  describe('use chart view component in chart mode', () => {
    beforeEach(fakeAsync(() => {
      component.mode = 'chart'
      fixture.detectChanges()
      chartViewComponent = fixture.debugElement.query(
        By.directive(ChartViewComponent)
      ).componentInstance
      chartViewComponent.chartConfig$.next(chartConfigMock)
    }))
    it('creates a chart view component to render data', () => {
      expect(
        fixture.debugElement.query(By.directive(ChartViewComponent))
      ).toBeTruthy()
    })
    it('does not create a table view component to render data', () => {
      expect(
        fixture.debugElement.query(By.directive(TableViewComponent))
      ).toBeFalsy()
    })
    it('calls setChartConfig', () => {
      expect(facade.setChartConfig).toHaveBeenCalledWith(chartConfigMock)
    })
  })

  describe('getDatavizConfig', () => {
    it.each([
      ['chart', chartConfigMock],
      ['table', null],
    ] as const)(
      'returns the %s view, the selected link and its chart config',
      fakeAsync((mode, expectedChartConfig) => {
        component.mode = mode
        fixture.detectChanges()
        facade.dataLinks$.next(someDataLinksFixture())
        facade.geoDataLinks$.next([])
        facade.chartConfig$.next(chartConfigMock)
        flushMicrotasks()

        expect(component.getDatavizConfig()).toEqual({
          view: mode,
          source: someDataLinksFixture()[1],
          chartConfig: expectedChartConfig,
        })
      })
    )
  })

  describe('while the features of the selected link are counted', () => {
    let count$: Subject<boolean>
    beforeEach(() => {
      const service = TestBed.inject(
        MdViewService
      ) as unknown as MdViewServiceMock
      count$ = new Subject()
      service.count$ = count$
      component.mode = 'chart'
      component.selectedLink$.next(someDataLinksFixture()[0])
      fixture.detectChanges()
      chartViewComponent = fixture.debugElement.query(
        By.directive(ChartViewComponent)
      ).componentInstance
    })
    function countingMask() {
      return fixture.debugElement.query(
        By.css('[data-test="counting-features"]')
      )
    }
    it('does not give the link to the chart before the count, and shows it is loading', () => {
      expect(chartViewComponent.link).toBeNull()
      expect(countingMask()).toBeTruthy()
    })
    it('gives the link to the chart when it is under the limit', () => {
      count$.next(false)
      fixture.detectChanges()
      expect(chartViewComponent.link).toEqual(someDataLinksFixture()[0])
      expect(countingMask()).toBeFalsy()
    })
    it('keeps the previous link of the chart while counting the next one', () => {
      count$.next(false)
      fixture.detectChanges()
      component.selectedLink$.next(someDataLinksFixture()[1])
      fixture.detectChanges()
      expect(chartViewComponent.link).toEqual(someDataLinksFixture()[0])
      expect(countingMask()).toBeTruthy()
    })
    it('replaces the chart with a warning when it is over the limit', () => {
      count$.next(true)
      fixture.detectChanges()
      expect(
        fixture.debugElement.query(By.directive(PopupAlertComponent))
      ).toBeTruthy()
      expect(
        fixture.debugElement.query(By.directive(ChartViewComponent))
      ).toBeFalsy()
    })
  })

  describe('when the selected link has too many features', () => {
    beforeEach(() => {
      const service = TestBed.inject(
        MdViewService
      ) as unknown as MdViewServiceMock
      service.exceeds$.next(true)
    })
    it('replaces the chart with a warning in chart mode', () => {
      component.mode = 'chart'
      fixture.detectChanges()
      expect(
        fixture.debugElement.query(By.directive(PopupAlertComponent))
      ).toBeTruthy()
      expect(
        fixture.debugElement.query(By.directive(ChartViewComponent))
      ).toBeFalsy()
    })
    it('still displays the table in table mode', () => {
      component.mode = 'table'
      fixture.detectChanges()
      expect(
        fixture.debugElement.query(By.directive(PopupAlertComponent))
      ).toBeFalsy()
      expect(
        fixture.debugElement.query(By.directive(TableViewComponent))
      ).toBeTruthy()
    })
  })
})
