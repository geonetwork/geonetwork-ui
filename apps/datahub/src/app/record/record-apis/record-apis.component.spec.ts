import { ChangeDetectorRef } from '@angular/core'
import { By } from '@angular/platform-browser'
import { RecordApiFormComponent } from '@geonetwork-ui/ui/elements'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { RecordApisComponent } from './record-apis.component'
import { DatasetServiceDistribution } from '@geonetwork-ui/common/domain/model/record'
import { MdViewFacade } from '@geonetwork-ui/feature/record'
import { BehaviorSubject } from 'rxjs'
import { MockBuilder } from 'ng-mocks'
import { provideI18n } from '@geonetwork-ui/util/i18n'

class MdViewFacadeMock {
  selectedApiLink$ = new BehaviorSubject([])
  apiLinks$ = new BehaviorSubject([])
}

const serviceDistributionMock = {
  type: 'service',
  url: new URL('http://myogcapifeatures.test'),
  accessServiceProtocol: 'ogcFeatures',
} as DatasetServiceDistribution

describe('RecordApisComponent', () => {
  let component: RecordApisComponent
  let fixture: ComponentFixture<RecordApisComponent>
  let facade

  beforeEach(() => MockBuilder(RecordApisComponent))

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        provideI18n(),
        {
          provide: MdViewFacade,
          useClass: MdViewFacadeMock,
        },
      ],
    }).compileComponents()
    facade = TestBed.inject(MdViewFacade)
    fixture = TestBed.createComponent(RecordApisComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })

  describe('API form rendering', () => {
    const getForm = () =>
      fixture.debugElement.query(By.directive(RecordApiFormComponent))
    it('renders the form when an API is opened, and keeps it once closed', () => {
      expect(getForm()).toBeFalsy()
      component.openRecordApiForm(serviceDistributionMock)
      component.updateView()
      expect(getForm()).toBeTruthy()
      component.closeRecordApiForm()
      component.updateView()
      expect(getForm()).toBeTruthy()
    })
  })

  describe('#openRecordApiForm', () => {
    beforeEach(() => {
      component.openRecordApiForm(serviceDistributionMock)
    })
    it('should update selectedApiLink', () => {
      expect(component.selectedApiLink).toEqual(serviceDistributionMock)
    })
    it('should update maxHeight for transition', () => {
      expect(component.maxHeight).toEqual('700px')
    })
    it('should update opacity for transition', () => {
      expect(component.opacity).toEqual(1)
    })
  })

  describe('#closeRecordApiForm', () => {
    it('should update selectedApiLink', () => {
      component.closeRecordApiForm()
      expect(component.selectedApiLink).toBeUndefined()
    })
    it('should update maxHeight for transition', () => {
      expect(component.maxHeight).toEqual('0px')
    })
    it('should update opacity for transition', () => {
      expect(component.opacity).toEqual(0)
    })
  })

  describe('keyboard and screen readers', () => {
    const panel = (): HTMLElement =>
      fixture.nativeElement.querySelector('[data-test="apiFormPanel"]')
    const refresh = () => {
      fixture.componentRef.injector.get(ChangeDetectorRef).markForCheck()
      fixture.detectChanges()
    }
    it('makes the closed panel inert', () => {
      expect(panel().hasAttribute('inert')).toBe(true)
      component.openRecordApiForm(serviceDistributionMock)
      refresh()
      expect(panel().hasAttribute('inert')).toBe(false)
    })
    it('gives the focus back to the button that opened the panel', () => {
      const trigger = document.createElement('button')
      document.body.appendChild(trigger)
      trigger.focus()
      component.openRecordApiForm(serviceDistributionMock)
      document.body.focus()
      component.openRecordApiForm(serviceDistributionMock)
      component.closeRecordApiForm()
      expect(document.activeElement).toBe(trigger)
      trigger.remove()
    })
  })

  describe('apiLinks$', () => {
    beforeEach(() => {
      const mockLinks = [
        { accessServiceProtocol: 'ogcFeatures' },
        { accessServiceProtocol: 'GPFDL' },
        { accessServiceProtocol: 'wms' },
      ] as DatasetServiceDistribution[]

      facade.apiLinks$.next(mockLinks)
    })
    it('should sort links with GPFDL protocol first', (done) => {
      component.apiLinks$.subscribe((sortedLinks) => {
        expect(sortedLinks).toEqual([
          { accessServiceProtocol: 'GPFDL' },
          { accessServiceProtocol: 'ogcFeatures' },
          { accessServiceProtocol: 'wms' },
        ])
        done()
      })
    })
  })
})
