import { TestBed } from '@angular/core/testing'
import { firstValueFrom, lastValueFrom, of, Subject, throwError } from 'rxjs'
import {
  LinkWithFeatureLimit,
  MAX_FEATURE_COUNT,
  MdViewService,
} from './mdview.service'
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

class DataServiceMock {
  getWfsFeatureCount = jest.fn((_url: string, name: string) =>
    of(name === 'big' ? 150 : 50)
  )
}

describe('MdViewService', () => {
  let service: MdViewService
  let dataService: DataServiceMock

  function setup(maxFeatureCount: number | null | undefined) {
    TestBed.configureTestingModule({
      providers: [
        { provide: DataService, useClass: DataServiceMock },
        { provide: MAX_FEATURE_COUNT, useValue: maxFeatureCount },
      ],
    })
    service = TestBed.inject(MdViewService)
    dataService = TestBed.inject(DataService) as unknown as DataServiceMock
  }

  describe('checkMaxFeatureCount$', () => {
    beforeEach(() => setup(100))

    it.each([
      ['a WFS link under the limit', createLink('small'), false],
      ['a WFS link over the limit', createLink('big'), true],
      ['a non-WFS link', createLink('big', 'wms'), false],
      ['no link', null, false],
    ])('gives %s with its limit state', async (_, link, exceedsLimit) => {
      const result = await lastValueFrom(
        service.checkMaxFeatureCount$(of(link))
      )
      expect(result).toEqual({ link, exceedsLimit })
    })

    it('does not count the features of a non-WFS link', async () => {
      await firstValueFrom(
        service.checkMaxFeatureCount$(of(createLink('big', 'wms')))
      )
      expect(dataService.getWfsFeatureCount).not.toHaveBeenCalled()
    })

    it('gives null while the features of a WFS link are counted', () => {
      const count$ = new Subject<number>()
      dataService.getWfsFeatureCount.mockReturnValueOnce(count$)
      const results: LinkWithFeatureLimit[] = []
      service
        .checkMaxFeatureCount$(of(createLink('big')))
        .subscribe((r) => results.push(r))

      expect(results).toEqual([null])
      count$.next(150)
      expect(results).toEqual([
        null,
        { link: createLink('big'), exceedsLimit: true },
      ])
    })

    it('does not give null for a link without a count', () => {
      const results: LinkWithFeatureLimit[] = []
      service
        .checkMaxFeatureCount$(of(createLink('big', 'wms')))
        .subscribe((r) => results.push(r))

      expect(results).toEqual([
        { link: createLink('big', 'wms'), exceedsLimit: false },
      ])
    })

    it('drops a pending count when another link is selected', () => {
      const count$ = new Subject<number>()
      dataService.getWfsFeatureCount.mockReturnValueOnce(count$)
      const link$ = new Subject<DatasetOnlineResource>()
      const results: LinkWithFeatureLimit[] = []
      service.checkMaxFeatureCount$(link$).subscribe((r) => results.push(r))

      link$.next(createLink('first'))
      link$.next(createLink('big', 'wms'))
      count$.next(150)

      expect(results).toEqual([
        null,
        { link: createLink('big', 'wms'), exceedsLimit: false },
      ])
    })

    it('gives the link as under the limit when counting its features fails', () => {
      dataService.getWfsFeatureCount.mockReturnValueOnce(
        throwError(() => new Error('wfs.featuretype.notfound'))
      )
      const link$ = new Subject<DatasetOnlineResource>()
      const results: LinkWithFeatureLimit[] = []
      service.checkMaxFeatureCount$(link$).subscribe((r) => results.push(r))

      link$.next(createLink('small'))
      link$.next(createLink('big'))

      expect(results).toEqual([
        null,
        { link: createLink('small'), exceedsLimit: false },
        null,
        { link: createLink('big'), exceedsLimit: true },
      ])
    })
  })

  describe('checkMaxFeatureCount$ without a max feature count', () => {
    it.each([null, undefined])(
      'never exceeds the limit when it is %s',
      async (maxFeatureCount) => {
        setup(maxFeatureCount)
        const link = createLink('big')
        const result = await firstValueFrom(
          service.checkMaxFeatureCount$(of(link))
        )
        expect(result).toEqual({ link, exceedsLimit: false })
        expect(dataService.getWfsFeatureCount).not.toHaveBeenCalled()
      }
    )
  })
})
