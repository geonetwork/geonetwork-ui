import { inject, Injectable, InjectionToken } from '@angular/core'
import { catchError, map, Observable, of, startWith, switchMap } from 'rxjs'
import { DataService } from '@geonetwork-ui/feature/dataviz'
import {
  DatasetOnlineResource,
  DatasetServiceDistribution,
} from '@geonetwork-ui/common/domain/model'

export const MAX_FEATURE_COUNT = new InjectionToken<number>('maxFeatureCount')

export interface LinkWithFeatureLimit {
  link: DatasetOnlineResource | null
  exceedsLimit: boolean
}

@Injectable({
  providedIn: 'root',
})
export class MdViewService {
  private maxFeatureCount =
    inject(MAX_FEATURE_COUNT, { optional: true }) ?? Infinity
  private dataService = inject(DataService)

  checkMaxFeatureCount$(
    link$: Observable<DatasetOnlineResource | null>
  ): Observable<LinkWithFeatureLimit | null> {
    return link$.pipe(
      switchMap((link) => {
        if (!this.needsCount(link)) {
          return of({ link, exceedsLimit: false })
        }
        return this.dataService
          .getWfsFeatureCount(link.url.toString(), link.name as string)
          .pipe(
            map((count) => ({
              link,
              exceedsLimit: count > this.maxFeatureCount,
            })),
            catchError(() => of({ link, exceedsLimit: false })),
            startWith(null)
          )
      })
    )
  }

  private needsCount(
    link: DatasetOnlineResource | null
  ): link is DatasetServiceDistribution {
    return (
      this.maxFeatureCount !== Infinity &&
      link?.type === 'service' &&
      link.accessServiceProtocol === 'wfs'
    )
  }
}
