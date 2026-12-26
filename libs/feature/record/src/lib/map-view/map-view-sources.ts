import { inject } from '@angular/core'
import { LayerStyle, WmsEndpoint } from '@camptocamp/ogc-client'
import {
  CatalogRecord,
  DatasetOnlineResource,
} from '@geonetwork-ui/common/domain/model/record'
import { DataService } from '@geonetwork-ui/feature/dataviz'
import { MapUtilsService } from '@geonetwork-ui/feature/map'
import {
  MapContext,
  MapContextLayer,
  MapContextLayerWms,
} from '@geospatial-sdk/core'
import { from, Observable, of, throwError } from 'rxjs'
import { map } from 'rxjs/operators'

/**
 * Finds what to show on the map for a link: its styles, its layer and the extent of the record. It keeps no state.
 * Internal part of MapViewComponent, which has to create it in an injection context.
 */
export class MapViewSources {
  private dataService = inject(DataService)
  private mapUtils = inject(MapUtilsService)

  getStyles(
    link: DatasetOnlineResource | null | undefined
  ): Observable<(LayerStyle | DatasetOnlineResource)[]> {
    if (link?.type !== 'service') return of([])
    if (link.accessServiceProtocol === 'tms') {
      return from(this.dataService.getGeodataLinksFromTms(link, false)).pipe(
        map(
          (links) =>
            (links?.filter(
              (link) => link.accessServiceProtocol === 'maplibre-style'
            ) ?? []) as DatasetOnlineResource[]
        )
      )
    }
    if (link.accessServiceProtocol === 'wms') {
      return from(new WmsEndpoint(link.url.toString()).isReady()).pipe(
        map(
          (endpoint) =>
            endpoint.getLayerByName(link.name as string)?.styles ?? []
        )
      )
    }
    return of([])
  }

  getWmsImageFormat(
    link: DatasetOnlineResource | null | undefined
  ): Observable<string> {
    if (link?.type !== 'service' || link.accessServiceProtocol !== 'wms') {
      return of('')
    }
    const name = link.name as string
    return from(
      new WmsEndpoint(link.url.toString())
        .isReady()
        .then(async (endpoint) => {
          const description = await endpoint.describeLayer(name)
          const isOpaque = description
            ? description.owsType !== 'wfs'
            : endpoint.getLayerByName(name)?.opaque
          return isOpaque ? 'image/jpeg' : 'image/png'
        })
        .catch(() => 'image/png')
    )
  }

  getLayer(link: DatasetOnlineResource): Observable<MapContextLayer> {
    if (link.type === 'service' && link.accessServiceProtocol === 'wms') {
      return of({
        url: link.url.toString(),
        type: 'wms',
        name: link.name,
      } as MapContextLayerWms)
    } else if (
      link.type === 'service' &&
      link.accessServiceProtocol === 'tms'
    ) {
      // FIXME: here we're assuming that the TMS serves vector tiles only; should be checked with ogc-client first
      return of({
        url: link.url
          .toString()
          .replace(/\/?$/, `/${link.name}/{z}/{x}/{y}.pbf`),
        type: 'xyz',
        tileFormat: 'application/vnd.mapbox-vector-tile',
        name: link.name,
      })
    } else if (
      link.type === 'service' &&
      link.accessServiceProtocol === 'maplibre-style'
    ) {
      return of({
        type: 'maplibre-style',
        name: link.name,
        styleUrl: link.url.toString(),
      })
    } else if (
      link.type === 'service' &&
      link.accessServiceProtocol === 'wmts'
    ) {
      return of({
        url: link.url.toString(),
        type: 'wmts',
        name: link.name as string,
      })
    } else if (
      (link.type === 'service' &&
        (link.accessServiceProtocol === 'wfs' ||
          link.accessServiceProtocol === 'esriRest' ||
          link.accessServiceProtocol === 'ogcFeatures')) ||
      link.type === 'download'
    ) {
      const cacheActive = true // TODO implement whether should be true or false
      return this.dataService.readAsGeoJson(link, cacheActive).pipe(
        map((data) => ({
          type: 'geojson',
          data,
        }))
      )
    }
    return throwError(() => 'protocol not supported')
  }

  addRecordExtent(
    context: MapContext,
    metadata: Partial<CatalogRecord>
  ): MapContext {
    // overlay the record's declared spatial extent on top of the data layers
    const extentLayer = this.mapUtils.getRecordExtentLayer(metadata)
    const layers = extentLayer
      ? [...context.layers, extentLayer]
      : context.layers
    // the view (initial zoom) is derived from the data layer or, as a
    // fallback, from the record extent — independently from the overlay above
    if (context.view) return { ...context, layers }
    const extent = this.mapUtils.getRecordExtent(metadata)
    const view = extent ? { extent } : null
    return {
      ...context,
      layers,
      view,
    }
  }
}
