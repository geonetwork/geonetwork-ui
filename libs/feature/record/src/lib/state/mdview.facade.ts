import { Injectable, PLATFORM_ID, inject } from '@angular/core'
import { isPlatformServer } from '@angular/common'
import { select, Store } from '@ngrx/store'
import {
  catchError,
  defaultIfEmpty,
  filter,
  map,
  mergeMap,
  shareReplay,
  switchMap,
  toArray,
} from 'rxjs/operators'
import * as MdViewActions from './mdview.actions'
import * as MdViewSelectors from './mdview.selectors'
import { LinkClassifierService, LinkUsage } from '@geonetwork-ui/util/shared'
import { DatavizChartConfigModel } from '@geonetwork-ui/common/domain/model/dataviz/dataviz-configuration.model'
import {
  CatalogRecord,
  UserFeedback,
} from '@geonetwork-ui/common/domain/model/record'
import { AvatarServiceInterface } from '@geonetwork-ui/api/repository'
import { OgcApiRecord } from '@camptocamp/ogc-client'
import { combineLatest, from, of } from 'rxjs'
import { DataService } from '@geonetwork-ui/feature/dataviz'

@Injectable()
/**
 * The Metadata View Facade is used to render complete metadata records.
 * Supply it with an incomplete record (at least containing the uuid) and the
 * corresponding full record will be loaded.
 * To clear the current record use the `close()` method.
 */
export class MdViewFacade {
  private store = inject(Store)
  linkClassifier = inject(LinkClassifierService)
  private avatarService = inject(AvatarServiceInterface)
  dataService = inject(DataService)
  // the server does not query third-party services (delay, SSRF): the browser does
  private isServer = isPlatformServer(inject(PLATFORM_ID))

  isPresent$ = this.store.pipe(
    select(MdViewSelectors.getMetadataUuid),
    map((uuid) => !!uuid)
  )

  isMetadataLoading$ = this.store.pipe(
    select(MdViewSelectors.getMetadataIsLoading)
  )

  metadata$ = this.store.pipe(
    select(MdViewSelectors.getMetadata),
    filter((md) => !!md)
  )

  featureCatalog$ = this.store.pipe(select(MdViewSelectors.getFeatureCatalog))

  isIncomplete$ = this.store.pipe(
    select(MdViewSelectors.getMetadataIsIncomplete),
    filter((incomplete) => incomplete !== null)
  )

  isHighUpdateFrequency$ = this.metadata$.pipe(
    map((record) => {
      if (record.updateFrequency instanceof Object) {
        return (
          record.updateFrequency.per === 'day' &&
          record.updateFrequency.updatedTimes > 1
        )
      }

      return record.updateFrequency === 'continual'
    })
  )

  error$ = this.store.pipe(select(MdViewSelectors.getMetadataError))

  related$ = this.store.pipe(select(MdViewSelectors.getRelated))

  linkedRecords$ = this.store.pipe(select(MdViewSelectors.getLinkedRecords))

  chartConfig$ = this.store.pipe(select(MdViewSelectors.getChartConfig))

  allLinks$ = this.metadata$.pipe(
    map((record) =>
      'onlineResources' in record ? record.onlineResources : []
    ),
    shareReplay(1)
  )

  resourceDoi$ = this.metadata$.pipe(
    map((record) => {
      if (!record?.resourceIdentifiers?.length) return null
      const doiIdentifier = record.resourceIdentifiers.find(
        (id) =>
          id.codeSpace?.toLowerCase().includes('doi.org') ||
          id.code.startsWith('10.')
      )

      if (!doiIdentifier) return null

      return {
        code: doiIdentifier.code,
        url: doiIdentifier.url ? doiIdentifier.url : null,
      }
    }),
    shareReplay(1)
  )

  apiLinks$ = this.allLinks$.pipe(
    map((links) =>
      links.filter((link) => this.linkClassifier.hasUsage(link, LinkUsage.API))
    ),
    shareReplay(1)
  )

  mapApiLinks$ = this.allLinks$.pipe(
    map((links) =>
      links.filter((link) =>
        this.linkClassifier.hasUsage(link, LinkUsage.MAP_API)
      )
    ),
    shareReplay(1)
  )

  stacLinks$ = this.allLinks$.pipe(
    map((links) =>
      links.filter(
        (link) =>
          link.type === 'service' && link.accessServiceProtocol === 'stac'
      )
    ),
    shareReplay(1)
  )

  downloadLinks$ = this.allLinks$.pipe(
    map((links) =>
      links.filter((link) =>
        this.linkClassifier.hasUsage(link, LinkUsage.DOWNLOAD)
      )
    )
  )

  dataLinks$ = this.allLinks$.pipe(
    map((links) =>
      links.filter((link) => this.linkClassifier.hasUsage(link, LinkUsage.DATA))
    )
  )

  geoDataLinks$ = this.allLinks$.pipe(
    map((links) =>
      links.filter((link) =>
        this.linkClassifier.hasUsage(link, LinkUsage.GEODATA)
      )
    )
  )

  private geoDataLinksCheck$ = this.allLinks$.pipe(
    switchMap((links) =>
      from(links).pipe(
        mergeMap((link) => {
          if (this.linkClassifier.hasUsage(link, LinkUsage.GEODATA)) {
            if (
              link.type === 'service' &&
              link.accessServiceProtocol === 'ogcFeatures' &&
              !this.isServer
            ) {
              return from(
                this.dataService.getItemsFromOgcApi(link.url.href, link.name, 1)
              ).pipe(
                map((collectionRecords: OgcApiRecord[]) => {
                  return collectionRecords &&
                    collectionRecords[0] &&
                    collectionRecords[0].geometry
                    ? link
                    : null
                }),
                defaultIfEmpty(null),
                catchError((e) => {
                  console.error(e)
                  return of(null)
                })
              )
            } else {
              return of(link)
            }
          } else {
            return of(null)
          }
        }),
        toArray(),
        map((checkedLinks) => ({
          links,
          linksWithGeometry: checkedLinks.filter((link) => link !== null),
        }))
      )
    ),
    shareReplay(1)
  )

  geoDataLinksWithGeometry$ = combineLatest([
    this.allLinks$,
    this.geoDataLinksCheck$,
  ]).pipe(
    filter(([links, check]) => check.links === links),
    map(([, check]) => check.linksWithGeometry)
  )

  landingPageLinks$ = this.metadata$.pipe(
    map((record) => ('landingPage' in record ? [record.landingPage] : []))
  )

  otherLinks$ = this.allLinks$.pipe(
    map((links) =>
      links.filter((link) =>
        this.linkClassifier.hasUsage(link, LinkUsage.UNKNOWN)
      )
    )
  )

  userFeedbacks$ = this.store.pipe(select(MdViewSelectors.getUserFeedbacks))
  isAllUserFeedbackLoading$ = this.store.pipe(
    select(MdViewSelectors.getAllUserFeedbacksLoading)
  )
  isAddUserFeedbackLoading$ = this.store.pipe(
    select(MdViewSelectors.getAddUserFeedbacksLoading)
  )

  /**
   * This will show an incomplete record (e.g. from a search result) as a preview
   * Note: the full record will not be loaded automatically; use the `loadFull` method for that
   */
  setIncompleteMetadata(incomplete: CatalogRecord) {
    this.store.dispatch(MdViewActions.setIncompleteMetadata({ incomplete }))
  }

  /**
   * This will trigger the load of a full metadata record
   */
  loadFull(uuid: string) {
    this.store.dispatch(MdViewActions.loadFullMetadata({ uuid }))
  }

  closeMetadata() {
    this.store.dispatch(MdViewActions.closeMetadata())
  }

  setChartConfig(chartConfig: DatavizChartConfigModel) {
    this.store.dispatch(MdViewActions.setChartConfig({ chartConfig }))
  }

  /**
   * UserFeedbacks
   */
  addUserFeedback(userFeedback: UserFeedback) {
    this.store.dispatch(MdViewActions.addUserFeedback({ userFeedback }))
  }

  loadUserFeedbacks(datasetUuid: string) {
    this.store.dispatch(MdViewActions.loadUserFeedbacks({ datasetUuid }))
  }

  /**
   * loadFeatureCatalog
   */
  loadFeatureCatalog(metadata: CatalogRecord) {
    this.store.dispatch(MdViewActions.loadFeatureCatalog({ metadata }))
  }
}
