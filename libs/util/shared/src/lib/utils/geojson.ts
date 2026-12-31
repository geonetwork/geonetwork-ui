import type { DatasetSpatialExtent } from '@geonetwork-ui/common/domain/model/record'
import type {
  Feature,
  FeatureCollection,
  Geometry,
  Position,
  BBox,
} from 'geojson'

/**
 * @returns The geometry if available, otherwise null.
 */
export function getGeometryFromGeoJSON(
  data: FeatureCollection | Feature | Geometry
): Geometry | null {
  if (data.type === 'FeatureCollection') {
    return data?.features?.[0]?.geometry || null
  }
  if (data.type === 'Feature') {
    return data?.geometry || null
  }
  if (data.type === 'GeometryCollection') {
    return data?.geometries?.[0] || null
  }
  if (
    data.type === 'Polygon' ||
    data.type === 'Point' ||
    data.type === 'LineString' ||
    data.type === 'MultiPolygon' ||
    data.type === 'MultiPoint' ||
    data.type === 'MultiLineString'
  ) {
    return data || null
  }
  return null
}

// FIXME: this type should be more generic across the project
export type BoundingBox = [number, number, number, number]

/** Drops the Z bounds if present. */
export function to2dBoundingBox(bbox: BBox): BoundingBox {
  return bbox.length === 6 ? [bbox[0], bbox[1], bbox[3], bbox[4]] : bbox
}

export function isBoundingBox(value: unknown): value is BoundingBox {
  return (
    Array.isArray(value) &&
    value.length === 4 &&
    value.every((item) => typeof item === 'number')
  )
}

/**
 * Checks that a bounding box's coordinates stay within the valid
 * longitude (-180/180) and latitude (-90/90) ranges.
 */
export function isBoundingBoxWithinWorldExtent(bbox: BoundingBox): boolean {
  const [minX, minY, maxX, maxY] = bbox
  return (
    minX >= -180 &&
    maxX <= 180 &&
    minY >= -90 &&
    maxY <= 90 &&
    minX <= maxX &&
    minY <= maxY
  )
}

export function getGeometryBoundingBox(geometry: Geometry): BoundingBox {
  // use the bounding box if specified in the GeoJSON object
  if (geometry.bbox) {
    return to2dBoundingBox(geometry.bbox)
  }

  const coordinatesReducer = (prev: BoundingBox, coords: Position) =>
    [
      Math.min(prev[0], coords[0]),
      Math.min(prev[1], coords[1]),
      Math.max(prev[2], coords[0]),
      Math.max(prev[3], coords[1]),
    ] as BoundingBox
  const coordinatesArrayReducer = (
    prev: BoundingBox,
    coordsArray: Position[]
  ) => {
    const bbox = coordsArray.reduce(coordinatesReducer, emptyExtent)
    return [
      Math.min(prev[0], bbox[0]),
      Math.min(prev[1], bbox[1]),
      Math.max(prev[2], bbox[2]),
      Math.max(prev[3], bbox[3]),
    ] as BoundingBox
  }
  const emptyExtent = [Infinity, Infinity, -Infinity, -Infinity] as BoundingBox

  switch (geometry.type) {
    case 'MultiPolygon':
      return geometry.coordinates.reduce((prev, polygonCoords) => {
        const bbox = polygonCoords.reduce(coordinatesArrayReducer, emptyExtent)
        return [
          Math.min(prev[0], bbox[0]),
          Math.min(prev[1], bbox[1]),
          Math.max(prev[2], bbox[2]),
          Math.max(prev[3], bbox[3]),
        ] as BoundingBox
      }, emptyExtent)
    case 'GeometryCollection':
      return geometry.geometries.reduce((prev, geom) => {
        const bbox = getGeometryBoundingBox(geom)
        return [
          Math.min(prev[0], bbox[0]),
          Math.min(prev[1], bbox[1]),
          Math.max(prev[2], bbox[2]),
          Math.max(prev[3], bbox[3]),
        ] as BoundingBox
      }, emptyExtent)
    case 'Polygon':
    case 'MultiLineString':
      return geometry.coordinates.reduce(coordinatesArrayReducer, emptyExtent)
    case 'LineString':
    case 'MultiPoint':
      return geometry.coordinates.reduce<BoundingBox>(
        coordinatesReducer,
        emptyExtent
      )
    case 'Point':
      return coordinatesReducer(emptyExtent, geometry.coordinates)
  }
}

/**
 * Builds the GeoJSON Geometry matching the given bounding box.
 */
export function bboxToGeometry(bbox: BoundingBox): Geometry {
  const [minX, minY, maxX, maxY] = bbox
  if (minX > maxX && minX <= 180 && maxX >= -180) {
    // Split bounding boxes that cross the antimeridian (see RFC 7946, section 5.2).
    return {
      type: 'GeometryCollection',
      geometries: [
        bboxToGeometry([minX, minY, 180, maxY]),
        bboxToGeometry([-180, minY, maxX, maxY]),
      ],
    }
  }
  if (minX === maxX && minY === maxY) {
    return {
      type: 'Point',
      coordinates: [minX, minY],
    }
  }

  if (minX === maxX || minY === maxY) {
    return {
      type: 'LineString',
      coordinates: [
        [minX, minY],
        [maxX, maxY],
      ],
    }
  }

  return {
    type: 'Polygon',
    coordinates: [
      [
        [minX, minY],
        [minX, maxY],
        [maxX, maxY],
        [maxX, minY],
        [minX, minY],
      ],
    ],
  }
}

/**
 * Returns the geometry carried by a spatial extent, falling back to the polygon
 * derived from its bounding box. Returns null when the extent has neither.
 */
export function spatialExtentToGeometry(
  extent: DatasetSpatialExtent
): Geometry | null {
  if (extent.geometry) return extent.geometry
  if (extent.bbox) return bboxToGeometry(extent.bbox)
  return null
}

/**
 * Converts a list of dataset spatial extents into a GeoJSON FeatureCollection,
 * e.g. to be used as the data source of a map layer.
 */
export function spatialExtentsToFeatureCollection(
  extents: DatasetSpatialExtent[]
): FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: extents.reduce<Feature[]>((features, extent) => {
      const geometry = spatialExtentToGeometry(extent)
      if (geometry) {
        features.push({ type: 'Feature', properties: {}, geometry })
      }
      return features
    }, []),
  }
}
