import { inject, Injectable, Injector } from '@angular/core'
import type { Geometry } from 'geojson'
import {
  ES_QUERY_FIELDS_PRIORITY,
  ES_SOURCE_SUMMARY,
  EsQueryFieldsPriorityType,
} from './constant'
import {
  Aggregation,
  AggregationParams,
  AggregationsParams,
  FieldFilter,
  FieldFilters,
  FieldSort,
  FilterQuery,
  FiltersAggregationParams,
  SortByField,
} from '@geonetwork-ui/common/domain/model/search'
import { METADATA_LANGUAGE } from '../../metadata-language.token'
import {
  AggregationResult,
  EsSearchParams,
  FiltersAggregationResult,
  HistogramAggregationResult,
  REFERENCE_DATASET_CATEGORY,
  PossibleResourceTypesDefinition,
  RequestFields,
  SearchFilters,
  SortParams,
  TermsAggregationResult,
} from '@geonetwork-ui/api/metadata-converter'
import { toLang3 } from '@geonetwork-ui/util/i18n'
import { formatDate, isDateRange } from './date-range.utils'
import {
  CatalogRecord,
  LanguageCode,
} from '@geonetwork-ui/common/domain/model/record'
import { TranslateService } from '@ngx-translate/core'
import {
  bboxToGeometry,
  BoundingBox,
  getGeometryBoundingBox,
  isBoundingBox,
} from '@geonetwork-ui/util/shared'
import { getLength as getGeodesicLength } from 'ol/sphere.js'
import { LineString } from 'ol/geom.js'

export type DateRange = { start?: Date; end?: Date }

export const REFERENCE_DATASET_BOOST = 10
export const KEYWORD_BOOST = 10
const PARTIAL_MATCH_BOOST = 0.3

@Injectable({
  providedIn: 'root',
})
export class ElasticsearchService {
  private translateService = inject(TranslateService)
  private injector = inject(Injector)

  // runtime fields are computed using a Painless script
  // see: https://www.elastic.co/guide/en/elasticsearch/reference/current/runtime-mapping-fields.html
  private runtimeFields: Record<
    string,
    { script: string; type: 'keyword' | 'date' }
  > = {}

  private fieldAliases: Record<string, string> = {}

  // we're using getters in case the defined languages change over time
  private get metadataLang(): LanguageCode {
    const mdLangValue = this.injector.get(METADATA_LANGUAGE, null)
    return typeof mdLangValue === 'function' ? mdLangValue() : mdLangValue
  }

  getSearchRequestBody(
    aggregations: any = {},
    size = 0,
    from = 0,
    sortBy: SortByField = null,
    requestFields: RequestFields = null,
    searchFilters: SearchFilters = {},
    configFilters: SearchFilters = {},
    uuids?: string[],
    geometry?: Geometry
  ): EsSearchParams {
    const payload = {
      aggregations,
      from,
      size,
      sort: this.buildPayloadSort(sortBy),
      query: this.buildPayloadQuery(
        searchFilters,
        configFilters,
        uuids,
        geometry
      ),
      ...(size > 0 ? { track_total_hits: true } : {}),
      ...(requestFields && { _source: requestFields }),
    }
    this.processRuntimeFields(payload)
    return payload
  }

  // payload object will be mutated
  private processRuntimeFields(payload: EsSearchParams): EsSearchParams {
    const addMapping = (fieldName: string) => {
      if (!payload.runtime_mappings) payload.runtime_mappings = {}
      payload.runtime_mappings[fieldName] = {
        type: this.runtimeFields[fieldName].type,
        script: this.runtimeFields[fieldName].script,
      }
    }
    const lookForField = (node: unknown) => {
      if (Array.isArray(node)) {
        node.forEach(lookForField)
        return
      }
      if (typeof node !== 'object') return
      if ('field' in node && typeof node.field === 'string') {
        if (node.field in this.runtimeFields) {
          addMapping(node.field)
        }
      }
      for (const runtimeField in this.runtimeFields) {
        if (
          runtimeField in node &&
          (node[runtimeField] === 'asc' || node[runtimeField] === 'desc')
        ) {
          addMapping(runtimeField)
        }
        if (
          runtimeField in node &&
          typeof node[runtimeField] === 'object' &&
          node[runtimeField] !== null &&
          ('gte' in node[runtimeField] || 'lte' in node[runtimeField])
        ) {
          addMapping(runtimeField)
        }
        if (
          'query' in node &&
          typeof node.query === 'string' &&
          node.query.indexOf(runtimeField + ':') > -1
        ) {
          addMapping(runtimeField)
        }
      }
      for (const key in node) {
        if (typeof node[key] === 'object') lookForField(node[key])
      }
    }
    lookForField(payload.aggregations)
    lookForField(payload.sort)
    lookForField(payload.query)
    return payload
  }

  registerRuntimeField(
    fieldName: string,
    expression: string,
    type: 'keyword' | 'date' = 'keyword'
  ) {
    this.runtimeFields[fieldName] = { script: expression, type }
  }

  registerFieldAlias(fieldIdentifier: string, esFieldName: string) {
    this.fieldAliases[fieldIdentifier] = esFieldName
  }

  getMetadataByIdsPayload(uuids: string[]): EsSearchParams {
    return {
      query: {
        ids: {
          values: uuids,
        },
      },
      size: uuids.length,
    }
  }

  getRelatedRecordPayload(
    record: CatalogRecord,
    size = 6,
    _source = [...ES_SOURCE_SUMMARY, 'createDate']
  ): EsSearchParams {
    return {
      query: {
        bool: {
          must: [
            {
              more_like_this: {
                fields: [
                  'resourceTitleObject.default',
                  'resourceAbstractObject.default',
                  'allKeywords',
                ],
                like: [
                  {
                    doc: {
                      resourceTitleObject: {
                        default: record.title,
                      },
                      resourceAbstractObject: {
                        default: record.abstract,
                      },
                      allKeywords: record.keywords.map(
                        (keyword) => keyword.label
                      ),
                    },
                  },
                ],
                min_term_freq: 1,
                max_query_terms: 12,
              },
            },
            {
              terms: {
                isTemplate: ['n'],
              },
            },
            {
              terms: {
                draft: ['n', 'e'],
              },
            },
          ],
          must_not: [{ wildcard: { uuid: record.uniqueIdentifier } }],
        },
      },
      size,
      _source,
    }
  }

  private buildPayloadSort(sortBy: SortByField): SortParams {
    if (!sortBy || sortBy.length === 0) return undefined
    const fields = Array.isArray(sortBy[0])
      ? (sortBy as FieldSort[])
      : [sortBy as FieldSort]
    return fields.map((field) => {
      // Sort by nested array of dates only works with the explicit syntax
      if (field[1].endsWith('.date')) {
        const nestedPath = field[1].slice(0, field[1].lastIndexOf('.date'))
        return {
          [field[1]]: {
            order: field[0] as 'desc' | 'asc',
            mode: field[0] === 'desc' ? 'max' : 'min',
            missing: '_last',
            nested: {
              path: nestedPath,
            },
          },
        }
      }
      return { [field[1]]: field[0] }
    })
  }

  private injectLangInQueryStringFields(
    queryFieldsPriority: EsQueryFieldsPriorityType
  ) {
    const queryLang = this.getQueryLang()
    return Object.keys(queryFieldsPriority).reduce((query, field) => {
      const multiLangRegExp = /\$\{searchLang\}/g
      const isMultilangField = multiLangRegExp.test(field)
      const fieldPriority = queryFieldsPriority[field]
      return [
        ...query,
        ...(this.isCurrentSearchLang() && isMultilangField
          ? [
              `${field.replace(multiLangRegExp, queryLang)}^${
                fieldPriority + 10
              }`,
              field.replace(multiLangRegExp, '*') +
                (fieldPriority > 1 ? `^${fieldPriority}` : ''),
            ]
          : [
              field.replace(multiLangRegExp, queryLang) +
                (fieldPriority > 1 ? `^${fieldPriority}` : ''),
            ]),
      ]
    }, [])
  }

  private getQueryLang(): string {
    if (this.metadataLang) {
      const lang3 = toLang3(
        this.isCurrentSearchLang()
          ? this.translateService.getCurrentLang()
          : this.metadataLang
      )
      return `lang${lang3}`
    } else return '*'
  }
  private isCurrentSearchLang() {
    return this.metadataLang === 'current'
  }

  private findSpatialFilterExtent(
    filters: FieldFilters | FiltersAggregationParams | string
  ): BoundingBox | undefined {
    if (typeof filters === 'string') {
      return undefined
    }
    return Object.values(filters).find(isBoundingBox)
  }

  // builds a query matching records whose dates intersect the filter range
  private buildDateRangeQuery(searchField: string, dateRange: DateRange) {
    // fields ending with 'DateRange' maps as ES range type
    if (searchField.endsWith('DateRange')) {
      return {
        range: {
          [searchField]: {
            ...(dateRange.start && { gte: formatDate(dateRange.start) }),
            ...(dateRange.end && { lte: formatDate(dateRange.end) }),
            format: 'yyyy-MM-dd',
            relation: 'intersects',
          },
        },
      }
    }
    const minField = `${searchField}Min`
    const maxField = `${searchField}Max`
    if (minField in this.runtimeFields && maxField in this.runtimeFields) {
      // min/max runtime fields form an interval per record; match if it intersects the filter range
      const filter = [
        dateRange.start && {
          range: {
            [maxField]: {
              gte: formatDate(dateRange.start),
              format: 'yyyy-MM-dd',
            },
          },
        },
        dateRange.end && {
          range: {
            [minField]: {
              lte: formatDate(dateRange.end),
              format: 'yyyy-MM-dd',
            },
          },
        },
      ].filter(Boolean)
      return { bool: { filter } }
    }
    return {
      range: {
        [searchField]: {
          ...(dateRange.start && { gte: formatDate(dateRange.start) }),
          ...(dateRange.end && { lte: formatDate(dateRange.end) }),
          format: 'yyyy-MM-dd',
        },
      },
    }
  }

  private filtersToQuery(
    filters: FieldFilters | FiltersAggregationParams | string,
    spatialFilterExtent = this.findSpatialFilterExtent(filters)
  ): FilterQuery {
    const addQuote = (key: string) => (/^\/.+\/$/.test(key) ? key : `"${key}"`)
    const makeQuery = (filter: FieldFilter): string => {
      if (typeof filter === 'string') {
        return filter
      }
      return Object.keys(filter)
        .map((key) => {
          if (filter[key] === true) {
            return addQuote(key)
          }
          return `-${addQuote(key)}`
        })
        .join(' OR ')
    }
    let queryString =
      typeof filters === 'string'
        ? filters
        : Object.keys(filters)
            .filter((fieldname) => fieldname !== 'gn-ui-crossFieldFilter')
            .filter((fieldname) => !isBoundingBox(filters[fieldname]))
            .filter((fieldname) => !isDateRange(filters[fieldname]))
            .filter((fieldname) => !Array.isArray(filters[fieldname]))
            .filter(
              (fieldname) =>
                filters[fieldname] &&
                JSON.stringify(filters[fieldname]) !== '{}'
            )
            .map(
              (fieldname) =>
                `${this.fieldAliases[fieldname] ?? fieldname}:(${makeQuery(filters[fieldname])})`
            )
            .join(' AND ')
    if (filters['gn-ui-crossFieldFilter']) {
      queryString = `${queryString} AND (${filters['gn-ui-crossFieldFilter']})`
    }
    const queryRanges = Object.entries(filters).filter(([, value]) =>
      isDateRange(value)
    ) as [string, DateRange][]
    const queryParts = [
      queryString && {
        query_string: {
          query: queryString,
        },
      },
      ...queryRanges.map(([searchField, dateRange]) =>
        this.buildDateRangeQuery(searchField, dateRange)
      ),
      spatialFilterExtent && {
        geo_shape: {
          geom: {
            shape: {
              type: 'envelope',
              // spatialFilterExtent is [minX, minY, maxX, maxY]; envelope coordinates are [top-left, bottom-right]
              coordinates: [
                [spatialFilterExtent[0], spatialFilterExtent[3]],
                [spatialFilterExtent[2], spatialFilterExtent[1]],
              ],
            },
            relation: 'intersects',
          },
        },
      },
    ].filter(Boolean)
    return queryParts.length > 0 ? (queryParts as FilterQuery) : undefined
  }

  private mustNotFilters(): Record<string, unknown>[] {
    return [
      {
        query_string: {
          query: `resourceType:featureCatalog AND !resourceType:(${PossibleResourceTypesDefinition.dataset.join(
            ' OR '
          )}) AND !cl_level.key:dataset`,
        },
      },
    ]
  }

  private referenceDatasetQuery(): Record<string, unknown> {
    return {
      constant_score: {
        filter: {
          term: {
            'cat.keyword': REFERENCE_DATASET_CATEGORY,
          },
        },
        boost: REFERENCE_DATASET_BOOST,
      },
    }
  }

  // Keywords are not analyzed in the index: a query on full-text fields only matches them with the exact same case.
  // Here the whole search text is compared to each keyword (or to its beginning), ignoring case.
  private keywordQuery(
    type: 'term' | 'prefix',
    text: string,
    boost: number
  ): Record<string, unknown> {
    const queryLang = this.getQueryLang()
    const fields = [
      'tag.default',
      ...(queryLang === '*' ? [] : [`tag.${queryLang}`]),
    ]
    return {
      constant_score: {
        filter: {
          bool: {
            should: fields.map((field) => ({
              [type]: {
                [field]: { value: text, case_insensitive: true },
              },
            })),
          },
        },
        boost,
      },
    }
  }

  private buildPayloadQuery(
    { any, ...fieldSearchFilters }: SearchFilters,
    configFilters: SearchFilters,
    uuids?: string[],
    geometry?: Geometry
  ) {
    const must = [] as Record<string, unknown>[]
    const must_not = this.mustNotFilters()
    const should = [this.referenceDatasetQuery()] as Record<string, unknown>[]
    const filter = [this.queryFilterOnValues('isTemplate', 'n')] as Record<
      string,
      unknown
    >[]

    if (any) {
      must.push({
        query_string: {
          query: this.escapeSpecialCharacters(any),
          default_operator: 'AND',
          fields: this.injectLangInQueryStringFields(ES_QUERY_FIELDS_PRIORITY),
        },
      })
      should.push(this.keywordQuery('term', any.trim(), KEYWORD_BOOST))
    }
    // a spatial extent filter takes precedence over the preference geometry for boosting
    const spatialFilterExtent = this.findSpatialFilterExtent(fieldSearchFilters)
    const queryFilters = this.filtersToQuery(
      fieldSearchFilters,
      spatialFilterExtent
    )
    if (queryFilters) {
      filter.push(...queryFilters)
    }
    if (uuids) {
      filter.push({
        ids: {
          values: uuids,
        },
      })
    }
    const boostGeometry = spatialFilterExtent
      ? bboxToGeometry(spatialFilterExtent)
      : geometry
    if (boostGeometry) {
      // boosts applied using the filter geometry:
      // * records completely within the geometry receive a boost of 5
      // * records intersecting the geometry receive a boost of 2
      // * records close to the geometry center receive a boost of 5 (based on the `location` field)
      // * records on the outskirt of the geometry receive a boost of 2.5
      if (
        boostGeometry.type === 'Polygon' ||
        boostGeometry.type === 'MultiPolygon'
      ) {
        should.push({
          geo_shape: {
            geom: {
              shape: boostGeometry,
              relation: 'within',
            },
            boost: 5.0,
          },
        })
      }
      should.push({
        geo_shape: {
          geom: {
            shape: boostGeometry,
            relation: 'intersects',
          },
          boost: 2.0,
        },
      })

      // this will boost the results variably depending on their distance from the given geometry
      // note: this takes into account the `location` field of a record; this is generally the center of all spatial extents
      // combined, and thus the actual size/coverage of the record spatial extent isn't relevant here
      const bbox = getGeometryBoundingBox(boostGeometry)
      const center = [(bbox[0] + bbox[2]) / 2, (bbox[1] + bbox[3]) / 2]
      const northToCenter = new LineString([
        [center[0], bbox[3]],
        center,
      ]).transform('EPSG:4326', 'EPSG:3857')
      const southToCenter = new LineString([
        [center[0], bbox[1]],
        center,
      ]).transform('EPSG:4326', 'EPSG:3857')
      const westToCenter = new LineString([
        [bbox[0], center[1]],
        center,
      ]).transform('EPSG:4326', 'EPSG:3857')
      const eastToCenter = new LineString([
        [bbox[2], center[1]],
        center,
      ]).transform('EPSG:4326', 'EPSG:3857')
      // cutoff distance is the distance from where the boost will only be half of the max value
      // it is an average of the "size" of the bounding box in every direction, in meters
      const cutoffDistance =
        (getGeodesicLength(northToCenter) +
          getGeodesicLength(southToCenter) +
          getGeodesicLength(westToCenter) +
          getGeodesicLength(eastToCenter)) /
        4
      const pivot = Math.round(cutoffDistance)

      if (pivot > 0) {
        should.push({
          distance_feature: {
            field: 'location',
            pivot: `${pivot.toFixed(0)}m`,
            origin: center,
            boost: 5.0,
          },
        })
      }
    }

    return {
      bool: {
        must,
        must_not,
        should,
        filter,
      },
    }
  }

  buildMoreOnAggregationPayload(
    aggregations: any,
    key: string,
    searchFilters: SearchFilters,
    configFilters: SearchFilters
  ): EsSearchParams {
    return {
      aggregations: { [key]: aggregations[key] },
      size: 0,
      query: this.buildPayloadQuery(searchFilters, configFilters),
    }
  }

  queryFilterOnValues(key, values) {
    return !values || values.length <= 0
      ? {}
      : {
          terms: {
            [key]: [...values],
          },
        }
  }

  buildAutocompletePayload(query: string): EsSearchParams {
    const { bool: mainQuery } = this.buildPayloadQuery({ any: query }, {})
    return {
      query: {
        bool: {
          ...mainQuery,
          must: [
            {
              dis_max: {
                queries: [
                  // same scores as the `query_string` of the main search, but unfinished syntax (e.g. an unclosed quote)
                  // does not make the request fail
                  {
                    multi_match: {
                      query,
                      operator: 'and',
                      fields: this.injectLangInQueryStringFields(
                        ES_QUERY_FIELDS_PRIORITY
                      ),
                    },
                  },
                  {
                    multi_match: {
                      query,
                      type: 'bool_prefix',
                      operator: 'and',
                      fields: this.injectLangInQueryStringFields({
                        'resourceTitleObject.${searchLang}': 4,
                        'resourceAbstractObject.${searchLang}': 3,
                      }),
                      boost: PARTIAL_MATCH_BOOST,
                    },
                  },
                  this.keywordQuery('prefix', query, PARTIAL_MATCH_BOOST),
                ],
              },
            },
          ],
        },
      },
      _source: [
        'resourceTitleObject',
        'uuid',
        'resourceType',
        'cl_presentationForm',
      ],
      from: 0,
      size: 20,
    }
  }

  combineQueryGroups(queryGroups) {
    return queryGroups ? queryGroups.join(' AND ').trim() : ''
  }

  /**
   * Facets state is an object like this:
   *
   * {
   *   'tag': {
   *     'world': true,
   *     'vector': true
   *   },
   *   'availableInService' : {
   *     'availableInViewService': '+linkProtocol:\/OGC:WMS.*\/'
   *   },
   *   'resourceType': {
   *     'service': {
   *       'serviceType': {
   *         'OGC:WMS': true
   *         'OGC:WFS': false
   *       }
   *     },
   *     'download': {
   *       'serviceType': {
   *       }
   *     },
   *     'dataset': true
   *   }
   * }
   */
  // FIXME: this is not used anymore
  stateFiltersToQueryString(facetsState) {
    const query = []
    for (const indexKey in facetsState) {
      if (indexKey in facetsState) {
        const queryChunk = this.parseStateNode(
          indexKey,
          facetsState[indexKey],
          undefined
        )
        if (queryChunk) {
          query.push(queryChunk)
        }
      }
    }
    return this.combineQueryGroups(query)
  }

  // FIXME: this is not used anymore
  private parseStateNode(nodeName, node, indexKey) {
    let queryString = ''
    if (node && typeof node === 'object') {
      const chunks = []
      for (const p in node) {
        // nesting
        if (node[p] && typeof node[p] === 'object') {
          const nextLvlKey = Object.keys(node[p])[0]
          const nextLvlState = node[p][nextLvlKey]
          if (Object.keys(nextLvlState).length) {
            const nestedChunks = [nodeName + ':' + '"' + p + '"']
            const chunk = this.parseStateNode(
              nextLvlKey,
              nextLvlState,
              nextLvlKey
            ).trim()
            if (chunk) {
              nestedChunks.push(chunk)
            }
            chunks.push('(' + nestedChunks.join(' AND ') + ')')
          }
        } else {
          const chunk = this.parseStateNode(p, node[p], nodeName).trim()
          if (chunk) {
            chunks.push(chunk)
          }
        }
      }
      if (chunks && chunks.length) {
        queryString += '('
        queryString += chunks.join(' ')
        queryString += ')'
      }
    } else if (typeof node === 'string') {
      queryString += node
    } else if (node === true) {
      queryString += indexKey + ':"' + nodeName + '"'
    } else if (node === false) {
      queryString += '-' + indexKey + ':"' + nodeName + '"'
    }
    return queryString
  }

  private escapeSpecialCharacters(querystring) {
    return querystring.replace(
      /(\+|-|\/|&&|\|\||!|\{|\}|\[|\]\^|~|\?|:|\\{1}|\(|\))/g,
      '\\$1'
    )
  }

  buildAggregationsPayload(aggregations: AggregationsParams): any {
    const mapToESAggregation = (aggregation: AggregationParams) => {
      switch (aggregation.type) {
        case 'filters':
          return {
            filters: {
              filters: Object.keys(aggregation.filters).reduce((prev, curr) => {
                const filter = aggregation.filters[curr]
                return {
                  ...prev,
                  [curr]: this.filtersToQuery(filter)[0],
                }
              }, {}),
            },
          }
        case 'terms':
          return {
            terms: {
              size: aggregation.limit,
              field: aggregation.field,
              order: {
                [`_${aggregation.sort[1]}`]: aggregation.sort[0],
              },
              ...(aggregation.includeValues && {
                include: aggregation.includeValues,
              }),
              ...(aggregation.excludeValues && {
                exclude: aggregation.excludeValues,
              }),
            },
          }
        case 'histogram':
          return {
            histogram: {
              field: aggregation.field,
              interval: aggregation.interval,
            },
          }
      }
    }
    return Object.keys(aggregations).reduce(
      (prev, curr) => ({
        ...prev,
        [curr]: mapToESAggregation(aggregations[curr]),
      }),
      {}
    )
  }

  parseAggregationResult(
    result: AggregationResult,
    requestParam: AggregationParams
  ): Aggregation {
    switch (requestParam.type) {
      case 'filters':
        return {
          buckets: Object.keys(
            (result as FiltersAggregationResult).buckets
          ).map((key) => {
            const bucket = (result as FiltersAggregationResult).buckets[key]
            return {
              term: key,
              count: bucket.doc_count,
            }
          }),
        }
      case 'terms':
        return {
          buckets: (result as TermsAggregationResult).buckets.map((bucket) => ({
            term: bucket.key,
            count: bucket.doc_count,
          })),
        }
      case 'histogram': {
        const histogramResult = result as HistogramAggregationResult
        let buckets = Array.isArray(histogramResult.buckets)
          ? histogramResult.buckets
          : Object.keys(histogramResult.buckets).map(
              (key) => histogramResult.buckets[key]
            )
        buckets = buckets.map((bucket, index) => ({
          lowValue: bucket.key,
          highValue: buckets[index + 1]?.key, // this will return undefined on the last element (which we remove later)
          count: bucket.doc_count,
        }))
        buckets.pop() // see above
        return {
          buckets,
        }
      }
    }
  }
}
