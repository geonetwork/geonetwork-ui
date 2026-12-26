import { Injectable, inject } from '@angular/core'
import { LogService, parse, PARSE_DELIMITER } from '@geonetwork-ui/util/shared'
import { FacetPath, ModelBlock, ModelItem } from '@geonetwork-ui/ui/search'
import {
  FieldFilter,
  FieldFilters,
} from '@geonetwork-ui/common/domain/model/search'

interface AggEntry {
  key: string
  key_as_string?: string
  meta: Record<string, unknown>
  doc_count: number
}

type AggRequest = Record<string, any>
type AggResponse = Record<string, any>

@Injectable({
  providedIn: 'root',
})
export class FacetsService {
  private logger = inject(LogService)

  createFacetModel(
    requestAggregations: AggRequest,
    responseAggregations: AggResponse,
    isNested: boolean,
    path: string[] = []
  ): ModelBlock[] {
    return Object.keys(requestAggregations ?? {})
      .filter((key) => key in responseAggregations)
      .map((key) => {
        const response = responseAggregations[key]
        const block = {
          key,
          items: [] as ModelItem[],
          path: [...path, response.meta?.field || key],
          meta: response.meta,
        }
        return {
          ...block,
          ...this.readAggregation(
            requestAggregations[key],
            response,
            block.path
          ),
        } as ModelBlock
      })
  }

  private readAggregation(
    request: AggRequest,
    response: AggResponse,
    path: string[]
  ): Partial<ModelBlock> {
    if ('terms' in request) return this.readTerms(request, response, path)
    if ('histogram' in request)
      return this.readHistogram(request, response, path)
    if ('filters' in request) return this.readFilters(request, response, path)
    this.logger.warn('Unsupported aggregation config.', request)
    return {}
  }

  private readTerms(
    request: AggRequest,
    response: AggResponse,
    path: string[]
  ): Partial<ModelBlock> {
    return {
      type: 'terms',
      size: request.terms.size,
      more: response.sum_other_doc_count > 0,
      includeFilter: request.terms.include !== undefined,
      excludeFilter: request.terms.exclude !== undefined,
      items: response.buckets
        .filter((bucket: AggEntry) => bucket.key)
        .map((bucket: AggEntry) => {
          const value = bucket.key_as_string || bucket.key
          return {
            value,
            meta: bucket.meta,
            count: bucket.doc_count,
            path: [...path, String(value)],
          }
        }),
    }
  }

  private readHistogram(
    request: AggRequest,
    response: AggResponse,
    path: string[]
  ): Partial<ModelBlock> {
    const { size, keyed, interval, field } = request.histogram
    if (!keyed) {
      this.logger.warn(
        'Facet configuration error. Histogram are only supported with keyed mode.' +
          'eg. creationYearForResource: {histogram: { ' +
          'field: "creationYearForResource",' +
          'interval: 5,' +
          'keyed: true,' +
          'min_doc_count: 1}}'
      )
      return { type: 'histogram', size }
    }
    const buckets = Object.values<AggEntry>(response.buckets)
    return {
      type: 'histogram',
      size,
      items: buckets.map((bucket, i) => {
        const lowerBound = bucket.key
        const upperBound =
          buckets.length === 1
            ? lowerBound + Number(interval)
            : (buckets[i + 1]?.key ?? '*')
        return {
          value: `${lowerBound}-${upperBound}`,
          meta: bucket.meta,
          count: bucket.doc_count,
          query_string: `+${field}:[${lowerBound} TO ${upperBound}}`,
          path: [...path, String(lowerBound)],
        }
      }),
    }
  }

  private readFilters(
    request: AggRequest,
    response: AggResponse,
    path: string[]
  ): Partial<ModelBlock> {
    return {
      type: 'filters',
      size: request.filters.size,
      items: Object.entries<AggEntry>(response.buckets).map(
        ([value, bucket]) => ({
          value,
          meta: bucket.meta,
          count: bucket.doc_count,
          path: [...path, value],
          query_string: request.filters.filters[value].query_string.query,
        })
      ),
    }
  }

  /**
   * Compute the path value of a facet item. The path value is the last
   * element of the path array.
   * If the item is not selected, returns `null`
   * For 'terms' facet, it is a boolean, true when selected, false when
   * inverted.
   * For 'filters' and 'histogram', it is a lucene expression
   *
   * @param block model
   * @param item model
   */
  computeItemPathValue(block: ModelBlock, item: ModelItem) {
    const { selected, inverted } = item
    const { type } = block
    let value: unknown = !inverted

    if (selected) {
      if (type === 'filters' || type === 'histogram') {
        value = item.query_string
        if (inverted) {
          value = `-(${value})`
        }
      }
    } else {
      value = null
    }
    return value
  }

  /**
   * Create a new filter object that will be passed to the state.
   * It update recursively the object depending on the path structure.
   *
   * @param filters previous state
   * @param path of the updated item
   * @param value of the updated item
   */
  computeNewFiltersFromState(
    filters: FieldFilters,
    path: FacetPath,
    value: unknown
  ): FieldFilters {
    const clone = JSON.parse(JSON.stringify(filters))
    const getter = parse(path.join(PARSE_DELIMITER))
    if (value === null) {
      this.removePathFromFilters_(clone, path)
    } else {
      const setter = getter.assign
      setter(clone, value)
    }
    return clone
  }

  /**
   * Remove a filter in the state object, depending on the given path, which
   * could be deep in the parameter tree.
   * FIXME: revisit because filters cannot be recursive anymore!!!
   * @param filters state
   * @param path to remove from state
   */
  private removePathFromFilters_(
    fieldFilters: FieldFilters | FieldFilter,
    path: FacetPath
  ) {
    const head = path[0]
    const tail = path.slice(1)
    if (typeof fieldFilters !== 'object') return
    const filters = fieldFilters as FieldFilters
    for (const prop of Object.keys(filters)) {
      if (prop in filters) {
        if (head.toString() === prop && tail.length === 0) {
          delete filters[prop]
        } else {
          if ('object' === typeof filters[prop]) {
            this.removePathFromFilters_(filters[prop], tail)
            if (0 === Object.keys(filters[prop]).length) {
              delete filters[prop]
            }
          }
        }
      }
    }
  }

  /**
   * Compute filters recursive paths enabled in the state current
   * search
   * e.g [["tag.default", "land use"]]
   *
   * @param filters Search filters from state
   */
  findSelectedPaths(filters: FieldFilters): string[][] {
    const discoveredObjects: unknown[] = [] // For checking for cyclic object
    const path: string[] = []
    const results: string[][] = []

    ;(function find(obj: Record<string, any>) {
      for (const key of Object.keys(obj)) {
        if (typeof obj[key] !== 'object') {
          // Found a selected path
          path.push(key)
          results.push(Array.from(path))
          path.pop()
        }
        const o = obj[key] // The next object to be searched
        if (o && typeof o === 'object') {
          if (!discoveredObjects.find((discovered) => discovered === o)) {
            // check for cyclic link
            path.push(key)
            discoveredObjects.push(o)
            find(o)
            path.pop()
          }
        }
      }
    })(filters)

    return results
  }
}
