import {
  UpdateFrequency,
  UpdateFrequencyCustom,
} from '@geonetwork-ui/common/domain/model/record'
import {
  ChainableFunction,
  combine,
  fallback,
  filterArray,
  getAtIndex,
  map,
  mapArray,
  pipe,
} from '../../function-utils'
import {
  type MaybeElement,
  findChildElement,
  findNestedElement,
  findNestedElements,
  readAttribute,
  readText,
  XmlElement,
} from '../../xml-utils'
import { getUpdateFrequencyFromFrequencyCode } from '../utils/update-frequency.mapper'
import { findIdentification } from './identification'
import { extractDateTime } from './elements'

export function getUpdateFrequencyFromCustomPeriod(
  isoPeriod: string | null
): UpdateFrequencyCustom | null {
  if (!isoPeriod) return null
  const matches = isoPeriod.match(
    /^-?P(?:([0-9]+)Y)?(?:([0-9]+)M)?(?:([0-9]+)D)?T?(?:([0-9]+)H)?/
  )
  if (!matches) return null
  const years = parseInt(matches[1], 10) || 0
  const months = parseInt(matches[2], 10) || 0
  const days = parseInt(matches[3], 10) || 0
  const hours = parseInt(matches[4], 10) || 0
  if (years) {
    return {
      per: 'year',
      updatedTimes: 1,
    }
  } else if (months === 1) {
    return {
      per: 'month',
      updatedTimes: 1,
    }
  } else if (months) {
    return {
      per: 'year',
      updatedTimes: Math.round(12 / months),
    }
  } else if (days === 1) {
    return {
      per: 'day',
      updatedTimes: 1,
    }
  } else if (days >= 1 && days <= 7) {
    return {
      per: 'week',
      updatedTimes: Math.round(7 / days - 0.0001), // this is to make sure that 'every 2 days' = '3 times per week'
    }
  } else if (days) {
    return {
      per: 'month',
      updatedTimes: Math.round(30 / days),
    }
  } else if (hours) {
    return {
      per: 'day',
      updatedTimes: Math.round(24 / hours),
    }
  }
  return null
}

// from gmd:MD_MaintenanceInformation
export function extractUpdateFrequency(): ChainableFunction<
  MaybeElement,
  UpdateFrequency
> {
  return fallback(
    pipe(
      findChildElement('gmd:MD_MaintenanceFrequencyCode'),
      readAttribute('codeListValue'),
      map(getUpdateFrequencyFromFrequencyCode)
    ),
    pipe(
      findNestedElement(
        'gmd:userDefinedMaintenanceFrequency',
        'gts:TM_PeriodDuration'
      ),
      readText(),
      map(getUpdateFrequencyFromCustomPeriod)
    ),
    map(() => 'unknown')
  )
}

export function extractIdentificationDate(
  type: 'creation' | 'revision' | 'publication'
) {
  return pipe(
    findIdentification(),
    findNestedElements('gmd:citation', 'gmd:CI_Citation', 'gmd:date'),
    filterArray(
      pipe(
        findNestedElements(
          'gmd:CI_Date',
          'gmd:dateType',
          'gmd:CI_DateTypeCode'
        ),
        getAtIndex(0),
        readAttribute('codeListValue'),
        map((value) => value === type)
      )
    ),
    getAtIndex<MaybeElement>(0),
    findNestedElements('gmd:CI_Date', 'gmd:date'),
    getAtIndex(0),
    extractDateTime()
  )
}

export function readResourceUpdated(rootEl: XmlElement): Date | null {
  return extractIdentificationDate('revision')(rootEl)
}

export function readResourceCreated(rootEl: XmlElement): Date | null {
  return extractIdentificationDate('creation')(rootEl)
}

export function readResourcePublished(rootEl: XmlElement): Date | null {
  return extractIdentificationDate('publication')(rootEl)
}

export function readRecordUpdated(rootEl: XmlElement): Date | null {
  return pipe(findChildElement('gmd:dateStamp'), extractDateTime())(rootEl)
}

export function readUpdateFrequency(rootEl: XmlElement): UpdateFrequency {
  return pipe(
    findIdentification(),
    findNestedElement(
      'gmd:resourceMaintenance',
      'gmd:MD_MaintenanceInformation'
    ),
    extractUpdateFrequency(),
    map((updateFrequency) => updateFrequency || 'unknown')
  )(rootEl)
}

export function readTemporalExtents(rootEl: XmlElement) {
  return pipe(
    findIdentification(),
    findNestedElements('gmd:extent', 'gmd:EX_Extent', 'gmd:temporalElement'),
    mapArray(
      combine(
        findNestedElement(
          'gmd:EX_TemporalExtent',
          'gmd:extent',
          'gml:TimePeriod'
        ),
        findNestedElement(
          'gmd:EX_TemporalExtent',
          'gmd:extent',
          'gml:TimeInstant'
        )
      )
    ),
    mapArray(([periodEl, instantEl]) => {
      if (periodEl) {
        return pipe(
          combine(
            pipe(
              findChildElement('gml:beginPosition', false),
              readText(),
              map((dateStr) => (dateStr ? new Date(dateStr) : null))
            ),
            pipe(
              findChildElement('gml:endPosition', false),
              readText(),
              map((dateStr) => (dateStr ? new Date(dateStr) : null))
            )
          ),
          map(([start, end]) => ({
            start,
            end,
          }))
        )(periodEl)
      } else {
        return pipe(
          findChildElement('gml:timePosition', false),
          readText(),
          map((dateStr) => (dateStr ? new Date(dateStr) : null)),
          map((date) => ({
            start: date,
          }))
        )(instantEl)
      }
    })
  )(rootEl)
}
