import {
  CatalogRecord,
  DatasetRecord,
  UpdateFrequencyCode,
} from '@geonetwork-ui/common/domain/model/record'
import { format } from 'date-fns/format'
import { filterArray, map, pipe } from '../../function-utils'
import {
  appendChildren,
  createElement,
  createNestedChild,
  createNestedElement,
  findChildOrCreate,
  findNestedChildOrCreate,
  findNestedElement,
  findNestedElements,
  readAttribute,
  removeAllChildren,
  removeChildren,
  removeChildrenByName,
  setTextContent,
  writeAttribute,
  XmlElement,
} from '../../xml-utils'
import { findOrCreateIdentification } from './identification'
import { getISODuration, getMaintenanceFrequencyCode } from './codelists'
import { writeDateTime } from './elements'

export function writeUpdateFrequency(
  record: DatasetRecord,
  rootEl: XmlElement
) {
  pipe(
    findOrCreateIdentification(),
    findChildOrCreate('gmd:resourceMaintenance'),
    removeAllChildren(),
    findChildOrCreate('gmd:MD_MaintenanceInformation'),
    typeof record.updateFrequency === 'object'
      ? pipe(
          createNestedChild(
            'gmd:userDefinedMaintenanceFrequency',
            'gts:TM_PeriodDuration'
          ),
          setTextContent(getISODuration(record.updateFrequency))
        )
      : pipe(
          createNestedChild(
            'gmd:maintenanceAndUpdateFrequency',
            'gmd:MD_MaintenanceFrequencyCode'
          ),
          writeAttribute(
            'codeList',
            'http://standards.iso.org/iso/19139/resources/gmxCodelists.xml#MD_MaintenanceFrequencyCode'
          ),
          writeAttribute(
            'codeListValue',
            getMaintenanceFrequencyCode(
              record.updateFrequency as UpdateFrequencyCode
            ) as string
          )
        )
  )(rootEl)
}

export function writeRecordUpdated(record: CatalogRecord, rootEl: XmlElement) {
  pipe(
    findChildOrCreate('gmd:dateStamp'),
    removeAllChildren(),
    writeDateTime(record.recordUpdated as Date)
  )(rootEl)
}

export function removeResourceDate(
  type: 'revision' | 'creation' | 'publication'
) {
  return pipe(
    findOrCreateIdentification(),
    findNestedChildOrCreate('gmd:citation', 'gmd:CI_Citation'),
    removeChildren(
      pipe(
        findNestedElements('gmd:date'),
        filterArray(
          pipe(
            findNestedElement(
              'gmd:CI_Date',
              'gmd:dateType',
              'gmd:CI_DateTypeCode'
            ),
            readAttribute('codeListValue'),
            map((value) => value === type)
          )
        )
      )
    )
  )
}

export function appendResourceDate(
  date: Date,
  type: 'revision' | 'creation' | 'publication'
) {
  return pipe(
    findOrCreateIdentification(),
    findNestedChildOrCreate('gmd:citation', 'gmd:CI_Citation'),
    appendChildren(
      pipe(
        createNestedElement('gmd:date', 'gmd:CI_Date'),
        appendChildren(
          pipe(createElement('gmd:date'), writeDateTime(date)),
          pipe(
            createNestedElement('gmd:dateType', 'gmd:CI_DateTypeCode'),
            writeAttribute(
              'codeList',
              'http://standards.iso.org/iso/19139/resources/gmxCodelists.xml#CI_DateTypeCode'
            ),
            writeAttribute('codeListValue', type)
          )
        )
      )
    )
  )
}

export function writeResourceCreated(
  record: DatasetRecord,
  rootEl: XmlElement
) {
  removeResourceDate('creation')(rootEl)
  if (!record.resourceCreated) return
  appendResourceDate(record.resourceCreated, 'creation')(rootEl)
}

export function writeResourceUpdated(
  record: DatasetRecord,
  rootEl: XmlElement
) {
  removeResourceDate('revision')(rootEl)
  if (!record.resourceUpdated) return
  appendResourceDate(record.resourceUpdated, 'revision')(rootEl)
}

export function writeResourcePublished(
  record: DatasetRecord,
  rootEl: XmlElement
) {
  removeResourceDate('publication')(rootEl)
  if (!record.resourcePublished) return
  appendResourceDate(record.resourcePublished, 'publication')(rootEl)
}

export function writeTemporalExtents(
  record: DatasetRecord,
  rootEl: XmlElement
) {
  pipe(
    findOrCreateIdentification(),
    findNestedChildOrCreate('gmd:extent', 'gmd:EX_Extent'),
    removeChildrenByName('gmd:temporalElement'),
    appendChildren(
      ...record.temporalExtents.map((extent) =>
        pipe(
          createNestedElement('gmd:temporalElement', 'gmd:EX_TemporalExtent'),
          appendChildren(
            'start' in extent && 'end' in extent
              ? pipe(
                  createNestedElement('gmd:extent', 'gml:TimePeriod'),
                  appendChildren(
                    pipe(
                      createElement('gml:beginPosition'),
                      pipe(
                        extent.start
                          ? setTextContent(format(extent.start, 'yyyy-MM-dd'))
                          : writeAttribute('indeterminatePosition', 'unknown')
                      )
                    ),
                    pipe(
                      createElement('gml:endPosition'),
                      pipe(
                        extent.end
                          ? setTextContent(format(extent.end, 'yyyy-MM-dd'))
                          : writeAttribute('indeterminatePosition', 'unknown')
                      )
                    )
                  )
                )
              : pipe(
                  createNestedElement(
                    'gmd:extent',
                    'gml:TimeInstant',
                    'gml:timePosition'
                  ),
                  extent.start
                    ? setTextContent(format(extent.start, 'yyyy-MM-dd'))
                    : writeAttribute('indeterminatePosition', 'unknown')
                )
          )
        )
      )
    )
  )(rootEl)
}
