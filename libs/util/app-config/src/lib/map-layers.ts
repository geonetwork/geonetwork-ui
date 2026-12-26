import { LayerConfig } from './model'
import { MapContextLayer } from '@geospatial-sdk/core'

export function getMapContextLayerFromConfig(
  config: LayerConfig
): MapContextLayer {
  switch (config.TYPE) {
    case 'wms':
      return {
        type: 'wms',
        url: config.URL as string,
        name: config.NAME as string,
      }
    case 'wfs':
      return {
        type: 'wfs',
        url: config.URL as string,
        featureType: config.NAME as string,
      }
    case 'xyz':
      return {
        type: config.TYPE,
        url: config.URL as string,
      }
    case 'geojson':
      return {
        type: config.TYPE,
        ...(config.DATA
          ? { data: config.DATA }
          : { url: config.URL as string }),
      }
    case 'maplibre-style':
      return {
        type: config.TYPE,
        styleUrl: config.STYLE_URL as string,
        accessToken: config.ACCESS_TOKEN,
      }
  }
}
