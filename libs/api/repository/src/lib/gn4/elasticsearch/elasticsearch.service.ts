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
  FieldFilters,
  FieldSort,
  SortByField,
} from '@geonetwork-ui/common/domain/model/search'
import { METADATA_LANGUAGE } from '../../metadata-language.token'
import {
  AggregationResult,
  EsSearchParams,
  REFERENCE_DATASET_CATEGORY,
  PossibleResourceTypesDefinition,
  RequestFields,
  SearchFilters,
  SortParams,
} from '@geonetwork-ui/api/metadata-converter'
import { toLang3 } from '@geonetwork-ui/util/i18n'
import { parseAggregationResult, toEsAggregation } from './es-aggregations'
import { facetsStateToQueryString } from './es-facets-state'
import { filtersToQuery, findSpatialFilterExtent } from './es-filters'
import { getGeometryBoosts } from './es-geometry-boosts'
import {
  CatalogRecord,
  LanguageCode,
} from '@geonetwork-ui/common/domain/model/record'
import { TranslateService } from '@ngx-translate/core'
import { bboxToGeometry } from '@geonetwork-ui/util/shared'

export const REFERENCE_DATASET_BOOST = 5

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
    return (
      typeof mdLangValue === 'function' ? mdLangValue() : mdLangValue
    ) as LanguageCode
  }

  getSearchRequestBody(
    aggregations: any = {},
    size = 0,
    from = 0,
    sortBy: SortByField | null = null,
    requestFields: RequestFields | null = null,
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
    const visit = (node: unknown) => {
      if (typeof node !== 'object' || node === null) return
      for (const name in this.runtimeFields) {
        if (usesField(node, name)) {
          payload.runtime_mappings ??= {}
          payload.runtime_mappings[name] = { ...this.runtimeFields[name] }
        }
      }
      Object.values(node).forEach(visit)
    }
    visit(payload.aggregations)
    visit(payload.sort)
    visit(payload.query)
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

  private buildPayloadSort(sortBy: SortByField | null): SortParams | undefined {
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
    return Object.keys(queryFieldsPriority).reduce<string[]>((query, field) => {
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

  private filtersToQuery(filters: FieldFilters | string) {
    return filtersToQuery(filters, this.fieldAliases, this.runtimeFields)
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

  private buildPayloadQuery(
    { any, ...fieldSearchFilters }: SearchFilters,
    configFilters: SearchFilters,
    uuids?: string[],
    geometry?: Geometry
  ) {
    const must = [] as Record<string, unknown>[]
    const must_not = this.mustNotFilters()
    const should = [
      {
        constant_score: {
          filter: {
            term: {
              'cat.keyword': REFERENCE_DATASET_CATEGORY,
            },
          },
          boost: REFERENCE_DATASET_BOOST,
        },
      },
    ] as Record<string, unknown>[]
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
    }
    // a spatial extent filter takes precedence over the preference geometry for boosting
    const spatialFilterExtent = findSpatialFilterExtent(fieldSearchFilters)
    const queryFilters = this.filtersToQuery(fieldSearchFilters)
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
      should.push(...getGeometryBoosts(boostGeometry))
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

  queryFilterOnValues(key: string, values: string | string[]) {
    return !values || values.length <= 0
      ? {}
      : {
          terms: {
            [key]: [...values],
          },
        }
  }

  buildAutocompletePayload(query: string): EsSearchParams {
    return {
      query: {
        bool: {
          must: [
            this.queryFilterOnValues('isTemplate', 'n'),
            {
              multi_match: {
                query,
                type: 'bool_prefix',
                fields: this.injectLangInQueryStringFields({
                  'resourceTitleObject.${searchLang}': 4,
                  'resourceAbstractObject.${searchLang}': 3,
                  tag: 2,
                  resourceIdentifier: 1,
                }),
              },
            },
          ],

          must_not: this.mustNotFilters(),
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

  combineQueryGroups(queryGroups: string[]) {
    return queryGroups ? queryGroups.join(' AND ').trim() : ''
  }

  /** @deprecated this is not used anymore */
  stateFiltersToQueryString(facetsState: any) {
    return facetsStateToQueryString(facetsState)
  }

  private escapeSpecialCharacters(querystring: string) {
    return querystring.replace(
      /(\+|-|\/|&&|\|\||!|\{|\}|\[|\]\^|~|\?|:|\\{1}|\(|\))/g,
      '\\$1'
    )
  }

  buildAggregationsPayload(aggregations: AggregationsParams): any {
    return Object.keys(aggregations).reduce(
      (prev, curr) => ({
        ...prev,
        [curr]: toEsAggregation(aggregations[curr], (filter) =>
          this.filtersToQuery(filter)
        ),
      }),
      {}
    )
  }

  parseAggregationResult(
    result: AggregationResult,
    requestParam: AggregationParams
  ): Aggregation {
    return parseAggregationResult(result, requestParam)
  }
}

/** tells whether a part of a request aggregates, sorts or filters on the given field */
function usesField(node: object, name: string): boolean {
  const request = node as Record<string, unknown>
  const value = request[name]
  const isRange =
    typeof value === 'object' &&
    value !== null &&
    ('gte' in value || 'lte' in value)
  return (
    request['field'] === name ||
    value === 'asc' ||
    value === 'desc' ||
    isRange ||
    (typeof request['query'] === 'string' &&
      request['query'].includes(name + ':'))
  )
}
