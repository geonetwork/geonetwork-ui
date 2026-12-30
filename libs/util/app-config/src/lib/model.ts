import { Geometry } from 'geojson'

export interface GlobalConfig {
  GN4_API_URL: string
  DATAHUB_URL?: string
  EDIT_URL_TEMPLATE?: string
  PROXY_PATH?: string
  METADATA_LANGUAGE?: string
  LOGIN_URL?: string
  LOGOUT_URL?: string
  SETTINGS_URL?: string
  WEB_COMPONENT_EMBEDDER_URL?: string
  LANGUAGES?: string[]
  CONTACT_EMAIL?: string
  REUSE_FORM_URL?: string
}

export interface LayerConfig {
  TYPE: 'xyz' | 'wms' | 'wfs' | 'geojson' | 'maplibre-style'
  URL?: string
  NAME?: string
  DATA?: string
  STYLE_URL?: string
  ACCESS_TOKEN?: string
}

export interface MapConfig {
  MAX_ZOOM?: number
  DO_NOT_TILE_WMS: boolean
  MAX_EXTENT?: [number, number, number, number] // Expressed as [minx, miny, maxx, maxy]
  MAX_FEATURE_COUNT?: number
  EXTERNAL_VIEWER_URL_TEMPLATE?: string
  EXTERNAL_VIEWER_OPEN_NEW_TAB?: boolean
  DO_NOT_USE_DEFAULT_BASEMAP: boolean
  MAP_LAYERS: LayerConfig[]
}

export interface ThemeConfig {
  PRIMARY_COLOR: string
  SECONDARY_COLOR: string
  MAIN_COLOR: string
  BACKGROUND_COLOR: string
  HEADER_FOREGROUND_COLOR: string
  HEADER_BACKGROUND: string
  THUMBNAIL_PLACEHOLDER: string
  MAIN_FONT?: string
  TITLE_FONT?: string
  FONTS_STYLESHEET_URL?: string
  FAVICON?: string
}

export interface SearchPreset {
  sort: string
  name: string
  filters: Record<string, string[] | string>
}

export type GeocodingProviderName = 'geoadmin' | 'geonames' | 'geoplateforme'

export interface CustomSearchFieldConfig {
  name: string
  baseFilter: string
  excludeValues?: string[]
  includeValues?: string[]
  labelKey?: string
}

export interface GeocodingProviderLabelsConfig {
  MAIN?: string
  SECONDARY?: string
  TERTIARY?: string
}

export interface SearchConfig {
  RECORD_KIND_QUICK_FILTER?: boolean
  FILTER_GEOMETRY_URL?: string
  FILTER_GEOMETRY_DATA?: string
  DO_NOT_USE_DEFAULT_SEARCH_PRESET?: boolean
  SEARCH_PRESET?: SearchPreset[]
  ADVANCED_FILTERS?: string[]
  CUSTOM_FILTERS?: CustomSearchFieldConfig[]
  LIMIT?: number
  SPATIAL_EXTENT_MAX_FILE_SIZE?: number
  GEOCODING_PROVIDER?: GeocodingProviderName
  GEOCODING_PROVIDER_OPTIONS?: Record<
    string,
    string | number | boolean | string[]
  >
  GEOCODING_PROVIDER_LABELS?: GeocodingProviderLabelsConfig
}

export interface MetadataQualityConfig {
  ENABLED: boolean
}

export interface StacConfig {
  ITEM_URL_TEMPLATE?: string
}

export type NewRecordStandard = 'iso19139' | 'iso19115-3'

export interface EditorConfig {
  NEW_RECORD_DEFAULT_LANGUAGE?: string
  NEW_RECORD_STANDARD?: NewRecordStandard
}

export type CustomTranslations = { [translationKey: string]: string }
export type CustomTranslationsAllLanguages = {
  [lang: string]: CustomTranslations
}

export interface ConfigIssues {
  warnings: string[]
  errors: string[]
}

export interface AppConfig {
  global: GlobalConfig | null
  theme: ThemeConfig | null
  map: MapConfig | null
  search: SearchConfig | null
  metadataQuality: MetadataQualityConfig | null
  editor: EditorConfig | null
  stac: StacConfig | null
  translations: CustomTranslationsAllLanguages
}

export type ConfigSectionName = keyof AppConfig

export interface SearchConfig {
  FILTER_GEOMETRY?: Geometry
}
