import {
  CatalogRecord,
  CatalogRecordKeys,
} from '@geonetwork-ui/common/domain/model/record'
import { isFieldTranslatable } from './translate-utils'

export function isEqual<
  T extends
    | Array<unknown>
    | Record<string, unknown>
    | string
    | Date
    | number
    | URL
    | unknown,
>(a: T, b: T): boolean {
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((e, i) => isEqual(e, b[i]))
  } else if (a instanceof Date && b instanceof Date) {
    return a.getTime() === b.getTime()
  } else if (a instanceof URL && b instanceof URL) {
    return a.toString() === b.toString()
  } else if (a instanceof Object && b instanceof Object) {
    const aKeys = Object.keys(a)
    const bKeys = Object.keys(b)
    return (
      aKeys.length === bKeys.length &&
      aKeys.every((key) => isEqual(a[key], b[key]))
    )
  }
  return a === b
}

/**
 * Tells which fields must be written again: the ones with another value and, when the
 * languages of the record have changed, all the ones which can be translated
 */
export function getFieldChangeChecker(
  record: CatalogRecord,
  originalRecord: CatalogRecord
): (name: CatalogRecordKeys) => boolean {
  const isDifferent = (name: CatalogRecordKeys) =>
    !isEqual(record[name], originalRecord[name])
  const languagesChanged = isDifferent('otherLanguages')
  return (name) =>
    isDifferent(name) || (languagesChanged && isFieldTranslatable(name))
}
