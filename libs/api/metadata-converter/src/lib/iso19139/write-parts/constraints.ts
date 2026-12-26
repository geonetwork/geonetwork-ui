import {
  CatalogRecord,
  Constraint,
  LanguageCode,
} from '@geonetwork-ui/common/domain/model/record'
import { filterArray, map, mapArray, pipe, tap } from '../../function-utils'
import {
  allChildrenElement,
  appendChildren,
  createElement,
  createNestedElement,
  findChildrenElement,
  findNestedElements,
  readAttribute,
  removeChildren,
  writeAttribute,
  XmlElement,
} from '../../xml-utils'
import {
  writeLocalizedAnchor,
  writeLocalizedCharacterString,
  writeAnchor,
} from './elements'
import { findOrCreateIdentification } from './identification'

export function createConstraint(
  constraint: Constraint,
  type: 'legal' | 'security' | 'other',
  defaultLanguage: LanguageCode
) {
  if (type === 'security') {
    return pipe(
      createNestedElement(
        'gmd:resourceConstraints',
        'gmd:MD_SecurityConstraints'
      ),
      appendChildren(
        pipe(
          createElement('gmd:useLimitation'),
          'url' in constraint
            ? writeLocalizedAnchor(
                constraint.url,
                constraint.text,
                constraint.translations?.text,
                defaultLanguage
              )
            : writeLocalizedCharacterString(
                constraint.text,
                constraint.translations?.text,
                defaultLanguage
              )
        ),
        pipe(
          createNestedElement(
            'gmd:classification',
            'gmd:MD_ClassificationCode'
          ),
          writeAttribute(
            'codeList',
            'http://standards.iso.org/iso/19139/resources/gmxCodelists.xml#MD_ClassificationCode'
          ),
          writeAttribute('codeListValue', 'restricted')
        )
      )
    )
  } else if (type === 'legal') {
    return pipe(
      createNestedElement('gmd:resourceConstraints', 'gmd:MD_LegalConstraints'),
      appendChildren(
        pipe(
          createNestedElement(
            'gmd:accessConstraints',
            'gmd:MD_RestrictionCode'
          ),
          writeAttribute(
            'codeList',
            'http://standards.iso.org/iso/19139/resources/gmxCodelists.xml#MD_RestrictionCode'
          ),
          writeAttribute('codeListValue', 'otherRestrictions')
        ),
        pipe(
          createElement('gmd:otherConstraints'),
          'url' in constraint
            ? writeLocalizedAnchor(
                constraint.url,
                constraint.text,
                constraint.translations?.text,
                defaultLanguage
              )
            : writeLocalizedCharacterString(
                constraint.text,
                constraint.translations?.text,
                defaultLanguage
              )
        )
      )
    )
  }
  // other
  return pipe(
    createNestedElement(
      'gmd:resourceConstraints',
      'gmd:MD_Constraints',
      'gmd:useLimitation'
    ),
    'url' in constraint
      ? writeLocalizedAnchor(
          constraint.url,
          constraint.text,
          constraint.translations?.text,
          defaultLanguage
        )
      : writeLocalizedCharacterString(
          constraint.text,
          constraint.translations?.text,
          defaultLanguage
        )
  )
}

export function removeOtherConstraints() {
  return tap(
    pipe(
      findChildrenElement('gmd:resourceConstraints'),
      mapArray(
        removeChildren(
          pipe(
            findChildrenElement('gmd:MD_Constraints'),
            filterArray(
              pipe(
                findNestedElements('gmd:useLimitation'),
                (array) => array.length > 0
              )
            )
          )
        )
      )
    )
  )
}

export function removeSecurityConstraints() {
  return tap(
    pipe(
      findChildrenElement('gmd:resourceConstraints'),
      mapArray(
        removeChildren(
          pipe(
            findChildrenElement('gmd:MD_SecurityConstraints'),
            filterArray(
              pipe(
                findNestedElements('gmd:useLimitation'),
                (array) => array.length > 0
              )
            )
          )
        )
      )
    )
  )
}

export function removeLegalConstraints() {
  return tap(
    pipe(
      findChildrenElement('gmd:resourceConstraints'),
      mapArray(
        removeChildren(
          pipe(
            findChildrenElement('gmd:MD_LegalConstraints'),
            filterArray(
              pipe(
                findNestedElements(
                  'gmd:accessConstraints',
                  'gmd:MD_RestrictionCode'
                ),
                mapArray(readAttribute('codeListValue')),
                (restrictionCodes) =>
                  restrictionCodes.every((code) => code !== 'license')
              )
            )
          )
        )
      )
    )
  )
}

export function removeEmptyResourceConstraints() {
  return removeChildren(
    pipe(
      findChildrenElement('gmd:resourceConstraints'),
      filterArray(pipe(allChildrenElement, (array) => array.length === 0))
    )
  )
}

export function removeLicenses() {
  return removeChildren(
    pipe(
      findChildrenElement('gmd:resourceConstraints'),
      filterArray(
        pipe(
          findNestedElements(
            'gmd:MD_LegalConstraints',
            'gmd:accessConstraints',
            'gmd:MD_RestrictionCode'
          ),
          mapArray(readAttribute('codeListValue')),
          (restrictionCodes) =>
            restrictionCodes.some((code) => code === 'license')
        )
      )
    )
  )
}

export function createLicense(
  license: Constraint,
  defaultLanguage: LanguageCode
) {
  return pipe(
    createNestedElement('gmd:resourceConstraints', 'gmd:MD_LegalConstraints'),
    appendChildren(
      pipe(
        createNestedElement('gmd:accessConstraints', 'gmd:MD_RestrictionCode'),
        writeAttribute(
          'codeList',
          'http://standards.iso.org/iso/19139/resources/gmxCodelists.xml#MD_RestrictionCode'
        ),
        writeAttribute('codeListValue', 'license')
      ),
      pipe(
        createNestedElement('gmd:accessConstraints', 'gmd:MD_RestrictionCode'),
        writeAttribute(
          'codeList',
          'http://standards.iso.org/iso/19139/resources/gmxCodelists.xml#MD_RestrictionCode'
        ),
        writeAttribute('codeListValue', 'otherRestrictions')
      ),
      pipe(
        createElement('gmd:otherConstraints'),
        'url' in license
          ? writeAnchor(license.url, license.text)
          : writeLocalizedCharacterString(
              license.text,
              license.translations?.text,
              defaultLanguage
            )
      )
    )
  )
}

export function writeLicenses(record: CatalogRecord, rootEl: XmlElement) {
  pipe(
    findOrCreateIdentification(),
    removeLicenses(),
    appendChildren(
      ...record.licenses.map((license) =>
        createLicense(license, record.defaultLanguage)
      )
    )
  )(rootEl)
}

export function writeLegalConstraints(
  record: CatalogRecord,
  rootEl: XmlElement
) {
  pipe(
    findOrCreateIdentification(),
    removeLegalConstraints(),
    removeEmptyResourceConstraints(),
    appendChildren(
      ...record.legalConstraints.map((c) =>
        createConstraint(c, 'legal', record.defaultLanguage)
      )
    )
  )(rootEl)
}

export function writeSecurityConstraints(
  record: CatalogRecord,
  rootEl: XmlElement
) {
  pipe(
    findOrCreateIdentification(),
    removeSecurityConstraints(),
    removeEmptyResourceConstraints(),
    appendChildren(
      ...record.securityConstraints.map((c) =>
        createConstraint(c, 'security', record.defaultLanguage)
      )
    )
  )(rootEl)
}

export function writeOtherConstraints(
  record: CatalogRecord,
  rootEl: XmlElement
) {
  pipe(
    findOrCreateIdentification(),
    removeOtherConstraints(),
    removeEmptyResourceConstraints(),
    appendChildren(
      ...record.otherConstraints.map((c) =>
        createConstraint(c, 'other', record.defaultLanguage)
      )
    )
  )(rootEl)
}
