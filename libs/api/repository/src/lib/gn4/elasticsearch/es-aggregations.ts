import {
  AggregationResult,
  FiltersAggregationResult,
  HistogramAggregationResult,
  TermsAggregationResult,
} from '@geonetwork-ui/api/metadata-converter'
import {
  Aggregation,
  AggregationParams,
  FieldFilters,
  FilterQuery,
} from '@geonetwork-ui/common/domain/model/search'

export function toEsAggregation(
  aggregation: AggregationParams,
  toQuery: (filter: FieldFilters | string) => FilterQuery | undefined
) {
  switch (aggregation.type) {
    case 'filters':
      return {
        filters: {
          filters: Object.keys(aggregation.filters).reduce((prev, curr) => {
            const filter = aggregation.filters[curr]
            return {
              ...prev,
              [curr]: toQuery(filter)![0],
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

export function parseAggregationResult(
  result: AggregationResult,
  requestParam: AggregationParams
): Aggregation {
  switch (requestParam.type) {
    case 'filters':
      return {
        buckets: Object.keys((result as FiltersAggregationResult).buckets).map(
          (key) => {
            const bucket = (result as FiltersAggregationResult).buckets[key]
            return {
              term: key,
              count: bucket.doc_count,
            }
          }
        ),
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
      const rawBuckets: HistogramAggregationResult['buckets'] = Object.values(
        histogramResult.buckets
      )
      const buckets = rawBuckets.map((bucket, index) => ({
        lowValue: bucket.key,
        highValue: rawBuckets[index + 1]?.key, // this will return undefined on the last element (which we remove later)
        count: bucket.doc_count,
      }))
      buckets.pop() // see above
      return {
        buckets,
      }
    }
  }
}
