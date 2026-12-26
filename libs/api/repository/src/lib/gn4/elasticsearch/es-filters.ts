import {
  FieldFilter,
  FieldFilters,
  FilterQuery,
  FiltersAggregationParams,
} from '@geonetwork-ui/common/domain/model/search'
import { BoundingBox, isBoundingBox } from '@geonetwork-ui/util/shared'
import { DateRange, formatDate, isDateRange } from './date-range.utils'

type EsFilters = FieldFilters | FiltersAggregationParams | string

export function findSpatialFilterExtent(
  filters: EsFilters
): BoundingBox | undefined {
  if (typeof filters === 'string') {
    return undefined
  }
  return Object.values(filters).find(isBoundingBox)
}

export function filtersToQuery(
  filters: EsFilters,
  fieldAliases: Record<string, string>,
  runtimeFields: Record<string, unknown>
): FilterQuery | undefined {
  const spatialFilterExtent = findSpatialFilterExtent(filters)
  const addQuote = (key: string) => (/^\/.+\/$/.test(key) ? key : `"${key}"`)
  const makeQuery = (filter: FieldFilter): string => {
    if (typeof filter === 'string') {
      return filter
    }
    return Object.entries(filter)
      .map(([key, value]) => {
        if (value === true) {
          return addQuote(key)
        }
        return `-${addQuote(key)}`
      })
      .join(' OR ')
  }
  let queryString =
    typeof filters === 'string'
      ? filters
      : Object.entries(filters)
          .filter(
            ([fieldname, value]) =>
              fieldname !== 'gn-ui-crossFieldFilter' &&
              !isBoundingBox(value) &&
              !isDateRange(value) &&
              !Array.isArray(value) &&
              value &&
              JSON.stringify(value) !== '{}'
          )
          .map(
            ([fieldname, value]) =>
              `${fieldAliases[fieldname] ?? fieldname}:(${makeQuery(value)})`
          )
          .join(' AND ')
  const crossFieldFilter = (filters as FieldFilters)['gn-ui-crossFieldFilter']
  if (crossFieldFilter) {
    queryString = `${queryString} AND (${crossFieldFilter})`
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
      buildDateRangeQuery(searchField, dateRange, runtimeFields)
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

// builds a query matching records whose dates intersect the filter range
function buildDateRangeQuery(
  searchField: string,
  dateRange: DateRange,
  runtimeFields: Record<string, unknown>
) {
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
  if (minField in runtimeFields && maxField in runtimeFields) {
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
