import { inject, Injectable, InjectionToken } from '@angular/core'
import { catchError, combineLatest, map, Observable, of, switchMap } from 'rxjs'
import { MdViewFacade } from '../state'
import { DataService } from '@geonetwork-ui/feature/dataviz'
import { DatasetOnlineResource } from '@geonetwork-ui/common/domain/model'

export const MAX_FEATURE_COUNT = new InjectionToken<number>('maxFeatureCount')

@Injectable({
  providedIn: 'root',
})
export class MdViewService {
  private metadataViewFacade = inject(MdViewFacade)
  private maxFeatureCount =
    inject(MAX_FEATURE_COUNT, { optional: true }) ?? Infinity
  private dataService = inject(DataService)

  exceedsMaxFeatureCount$ = (
    selectedLink$: Observable<DatasetOnlineResource>
  ) => {
    if (this.maxFeatureCount === Infinity) {
      return of(false)
    }
    return combineLatest([
      this.metadataViewFacade.geoDataLinksWithGeometry$,
      selectedLink$,
    ]).pipe(
      map(([links, selectedLink]) =>
        selectedLink != null ? selectedLink : links[0]
      ),
      switchMap((link) => {
        return link && link.accessServiceProtocol === 'wfs'
          ? this.dataService
              .getWfsFeatureCount(link.url.toString(), link.name)
              .pipe(
                map((count) => count > this.maxFeatureCount),
                catchError(() => of(false))
              )
          : of(false)
      })
    )
  }
}
