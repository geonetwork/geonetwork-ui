import { ComponentFixture, TestBed } from '@angular/core/testing'
import { DatasetServiceDistribution } from '@geonetwork-ui/common/domain/model/record'
import { firstValueFrom } from 'rxjs'
import { Choice } from '@geonetwork-ui/ui/inputs'
import { GpfApiDlComponent as GpfApiDlComponent } from './gpf-api-dl.component'
import { provideI18n } from '@geonetwork-ui/util/i18n'
import { MockBuilder } from 'ng-mocks'
import { provideHttpClient } from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing'

const mockDatasetServiceDistribution: DatasetServiceDistribution = {
  url: new URL('https://api.example.com/data'),
  type: 'service',
  accessServiceProtocol: 'GPFDL',
}

describe('GpfApiDlComponent', () => {
  let component: GpfApiDlComponent
  let fixture: ComponentFixture<GpfApiDlComponent>

  beforeEach(() => MockBuilder(GpfApiDlComponent))

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        provideI18n(),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents()

    fixture = TestBed.createComponent(GpfApiDlComponent)
    component = fixture.componentInstance
    component.apiLink = mockDatasetServiceDistribution
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })
  describe('When panel is opened', () => {
    it('should set the links and initial values correctly', async () => {
      expect(component.apiBaseUrl).toBe('https://api.example.com/data')
      expect(component.format$.getValue()).toBe('')
      expect(component.zone$.getValue()).toBe('')
      expect(component.crs$.getValue()).toBe('')
      const url = await firstValueFrom(component.apiQueryUrl$)
      expect(url).toBe('https://api.example.com/data?page=1')
    })
  })
  describe('When URL params are changed', () => {
    describe('When Format changed', () => {
      const bucketFormat: Choice[] = [
        { value: 'SHP', label: 'SHP' },
        { value: 'json', label: 'json' },
        { value: 'SQL', label: 'SQL' },
      ]
      const mockFormat = 'SHP'
      const mockBadFormat = 'notAFormat'
      it('should be a correct format', async () => {
        jest.spyOn(component, 'resetPage')
        component.bucketPromisesFormat = bucketFormat
        component.setFormat(mockFormat)
        expect(component.format$.getValue()).toBe(mockFormat)
        expect(component.resetPage).toHaveBeenCalled()
      })

      it('should not be a correct format', async () => {
        component.bucketPromisesFormat = bucketFormat
        component.setFormat(mockBadFormat)
        expect(component.format$.getValue()).toBe('')
      })
    })
    describe('When CRS changed', () => {
      const bucketCRS: Choice[] = [
        { value: 'CRS12', label: 'CRS1' },
        { value: 'CRS2', label: 'CRS2' },
        { value: 'CRS3', label: 'CRS3' },
      ]
      const mockCRS = 'CRS12'
      const mockBadCRS = 'notACRS'
      it('should be a correct CRS', async () => {
        jest.spyOn(component, 'resetPage')
        component.bucketPromisesCrs = bucketCRS
        component.setCrs(mockCRS)
        expect(component.crs$.getValue()).toBe(mockCRS)
        expect(component.resetPage).toHaveBeenCalled()
      })

      it('should not be a correct CRS', async () => {
        component.bucketPromisesCrs = bucketCRS
        component.setCrs(mockBadCRS)
        expect(component.crs$.getValue()).toBe('')
      })
    })
    describe('When Zone changed', () => {
      const bucketZone: Choice[] = [
        { value: 'D01', label: 'D01' },
        { value: 'D02', label: 'D02' },
        { value: 'D03', label: 'D03' },
      ]
      const mockZone = 'D03'
      const mockBadZone = 'notAZone'
      it('should be a correct Zone', async () => {
        jest.spyOn(component, 'resetPage')
        component.bucketPromisesZone = bucketZone
        component.setZone(mockZone)
        expect(component.zone$.getValue()).toBe(mockZone)
        expect(component.resetPage).toHaveBeenCalled()
      })

      it('should not be a correct Zone', async () => {
        component.bucketPromisesZone = bucketZone
        component.setZone(mockBadZone)
        expect(component.zone$.getValue()).toBe('')
      })
    })

    describe('When EditionDate changed', () => {
      const mockEditionDate = '2022-04-30'
      const mockBadEditionDate = '88-88-88'
      it('hould be a correct edition date', () => {
        jest.spyOn(component, 'resetPage')
        component.setEditionDate(mockEditionDate)
        expect(component.editionDate$.getValue()).toBe(mockEditionDate)
        expect(component.resetPage).toHaveBeenCalled()
      })
      it('should not be a correct edition date', () => {
        component.setEditionDate(mockBadEditionDate)
        expect(component.editionDate$.getValue()).toBe('')
      })
    })

    describe('When Url is reset', () => {
      it('Should reset zone, format, crs, page and size value', () => {
        component.resetUrl()
        expect(component.zone$.getValue()).toBe('null')
        expect(component.format$.getValue()).toBe('null')
        expect(component.crs$.getValue()).toBe('null')
        expect(component.page$.getValue()).toBe(1)
      })
    })

    describe('When page is reset', () => {
      it('Should reset page value', () => {
        component.resetPage()
        expect(component.page$.getValue()).toBe(1)
      })
    })
  })

  describe('requests of the list and of the page count', () => {
    let http: HttpTestingController
    let list: unknown
    let pageMax: number

    const pendingRequests = () => http.match(() => true)

    beforeEach(() => {
      http = TestBed.inject(HttpTestingController)
      component.bucketPromisesZone = [
        { value: 'D01', label: 'D01' },
        { value: 'D02', label: 'D02' },
      ]
      component.listFilteredProduct$.subscribe((value) => (list = value))
      component.pageMax$.subscribe((value) => (pageMax = value))
      pendingRequests().forEach((request) =>
        request.flush({ entry: ['initial'], totalentries: 1 })
      )
    })

    it('sends one request when a filter changes', () => {
      component.setZone('D01')
      const requests = pendingRequests()
      expect(requests.length).toBe(1)
      requests[0].flush({ entry: ['D01'], totalentries: 101 })
      expect(list).toEqual(['D01'])
      expect(pageMax).toBe(3)
    })

    it('ignores the late answer of a previous filter', () => {
      component.setZone('D01')
      const previousRequests = pendingRequests()
      component.setZone('D02')
      pendingRequests().forEach((request) =>
        request.flush({ entry: ['D02'], totalentries: 1 })
      )
      previousRequests
        .filter((request) => !request.cancelled)
        .forEach((request) => request.flush({ entry: ['D01'] }))
      expect(list).toEqual(['D02'])
    })
  })
})
