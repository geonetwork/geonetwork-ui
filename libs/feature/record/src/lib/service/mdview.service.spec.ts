import { TestBed } from '@angular/core/testing'
import { BehaviorSubject, firstValueFrom, of, Subject, throwError } from 'rxjs'
import { MAX_FEATURE_COUNT, MdViewService } from './mdview.service'
import { MdViewFacade } from '../state'
import { DataService } from '@geonetwork-ui/feature/dataviz'
import { DatasetOnlineResource } from '@geonetwork-ui/common/domain/model'

function createLink(
  name: string,
  accessServiceProtocol = 'wfs'
): DatasetOnlineResource {
  return {
    type: 'service',
    accessServiceProtocol,
    url: new URL('http://example.com'),
    name,
  } as DatasetOnlineResource
}

class MdViewFacadeMock {
  geoDataLinksWithGeometry$ = new BehaviorSubject<DatasetOnlineResource[]>([])
}

class DataServiceMock {
  getWfsFeatureCount = jest.fn((_url: string, name: string) =>
    of(name === 'big' ? 150 : 50)
  )
}

describe('MdViewService', () => {
  let service: MdViewService
  let facade: MdViewFacadeMock
  let dataService: DataServiceMock

  function setup(maxFeatureCount: number | null | undefined) {
    TestBed.configureTestingModule({
      providers: [
        { provide: MdViewFacade, useClass: MdViewFacadeMock },
        { provide: DataService, useClass: DataServiceMock },
        { provide: MAX_FEATURE_COUNT, useValue: maxFeatureCount },
      ],
    })
    service = TestBed.inject(MdViewService)
    facade = TestBed.inject(MdViewFacade) as unknown as MdViewFacadeMock
    dataService = TestBed.inject(DataService) as unknown as DataServiceMock
  }

  describe('exceedsMaxFeatureCount$', () => {
    beforeEach(() => setup(100))

    it.each([
      ['a WFS link under the limit', createLink('small'), false],
      ['a WFS link over the limit', createLink('big'), true],
      ['a non-WFS link', createLink('big', 'wms'), false],
      ['no link', null, false],
    ])('emits the expected value for %s', async (_, link, expected) => {
      const result = await firstValueFrom(
        service.exceedsMaxFeatureCount$(of(link))
      )
      expect(result).toBe(expected)
    })

    it('does not count the features of a non-WFS link', async () => {
      await firstValueFrom(
        service.exceedsMaxFeatureCount$(of(createLink('big', 'wms')))
      )
      expect(dataService.getWfsFeatureCount).not.toHaveBeenCalled()
    })

    it('uses the first geodata link of the record when no link is selected', async () => {
      facade.geoDataLinksWithGeometry$.next([createLink('big')])
      const result = await firstValueFrom(
        service.exceedsMaxFeatureCount$(of(null))
      )
      expect(result).toBe(true)
      expect(dataService.getWfsFeatureCount).toHaveBeenCalledWith(
        'http://example.com/',
        'big'
      )
    })

    it('emits a new value each time the selected link changes', () => {
      const link$ = new Subject<DatasetOnlineResource>()
      const results: boolean[] = []
      service.exceedsMaxFeatureCount$(link$).subscribe((r) => results.push(r))

      link$.next(createLink('small'))
      link$.next(createLink('big'))
      link$.next(createLink('big', 'wms'))

      expect(results).toEqual([false, true, false])
    })

    it('keeps emitting when counting the features fails', () => {
      dataService.getWfsFeatureCount.mockReturnValueOnce(
        throwError(() => new Error('wfs.featuretype.notfound'))
      )
      const link$ = new Subject<DatasetOnlineResource>()
      const results: boolean[] = []
      service.exceedsMaxFeatureCount$(link$).subscribe((r) => results.push(r))

      link$.next(createLink('small'))
      link$.next(createLink('big'))

      expect(results).toEqual([false, true])
    })
  })

  describe('exceedsMaxFeatureCount$ without a max feature count', () => {
    it.each([null, undefined])(
      'never exceeds the limit when it is %s',
      async (maxFeatureCount) => {
        setup(maxFeatureCount)
        const result = await firstValueFrom(
          service.exceedsMaxFeatureCount$(of(createLink('big')))
        )
        expect(result).toBe(false)
        expect(dataService.getWfsFeatureCount).not.toHaveBeenCalled()
      }
    )
  })
})
