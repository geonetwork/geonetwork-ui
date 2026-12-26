import { LANG_2_TO_3_MAPPER, toLang2 } from '@geonetwork-ui/util/i18n'

const flatten = (
  base: string,
  obj: Record<string, unknown>,
  keepLevel = false
): Record<string, unknown> =>
  Object.keys(obj).reduce((prev, curr) => {
    const path = base ? `${base}.${curr}` : curr
    const val = obj[curr]
    if (keepLevel) {
      return { ...prev, [path]: flatten('', val as Record<string, unknown>) }
    } else if (typeof val === 'object' && !Array.isArray(val)) {
      return {
        ...prev,
        ...flatten(path, val as Record<string, unknown>),
      }
    } else {
      return { ...prev, [path]: val }
    }
  }, {})

const checkKeys = (
  input: Record<string, string>,
  mandatory: string[],
  optional: string[]
) => {
  const keys = Object.keys(input)
  const missing = mandatory.filter((key) => keys.indexOf(key) === -1)
  const unrecognized = keys.filter(
    (key) => mandatory.indexOf(key) === -1 && optional.indexOf(key) === -1
  )
  return {
    missing,
    unrecognized,
  }
}

/**
 * Only keeps recognized keys, flatten nested values (to allow having "." in keys),
 * pushes warnings and errors to the given arrays; returns null in case of error
 */
export function parseConfigSection(
  fullConfigObj: Record<string, unknown>,
  sectionName: string,
  mandatoryKeys: string[],
  optionalKeys: string[],
  outWarnings: string[],
  outErrors: string[]
): Record<string, unknown> | null {
  if (typeof fullConfigObj[sectionName] !== 'object') {
    if (mandatoryKeys.length === 0) return null
    outErrors.push(`The [${sectionName}] mandatory section is missing.`)
    return null
  }

  const sectionConf = fullConfigObj[sectionName] as Record<string, string>
  const keysCheck = checkKeys(sectionConf, mandatoryKeys, optionalKeys)

  if (keysCheck.missing.length) {
    // note: this is not thrown to allow merging several Errors down the line
    outErrors.push(
      `In the [${sectionName}] section: ${keysCheck.missing.join(', ')}`
    )
    return null
  } else if (keysCheck.unrecognized.length) {
    outWarnings.push(
      `In the [${sectionName}] section: ${keysCheck.unrecognized.join(', ')}`
    )
    keysCheck.unrecognized.forEach((key) => delete sectionConf[key])
  }

  return sectionConf
}

/**
 * Same as parseConfigSection but keeps all keys, recognized or not
 * Also the first level is the language code (e.g. 'en')
 * This is optional
 */
export function parseTranslationsConfigSection(
  fullConfigObj: Record<string, unknown>,
  sectionName: string
): Record<string, unknown> {
  if (typeof fullConfigObj[sectionName] !== 'object') {
    return {}
  }
  return flatten(
    '',
    fullConfigObj[sectionName] as Record<string, unknown>,
    true
  )
}

/**
 * Same as parseConfigSection but handles an array of configs; this is
 * considered optional; returns null in case of error in at least one of
 * the sections
 */
export function parseMultiConfigSection(
  fullConfigObj: Record<string, unknown>,
  sectionName: string,
  mandatoryKeys: string[],
  optionalKeys: string[],
  outWarnings: string[],
  outErrors: string[]
): Record<string, unknown>[] | null {
  const sections = fullConfigObj[sectionName]
  if (!sections) {
    return []
  }
  if (!Array.isArray(sections)) {
    outErrors.push(`Expected [[${sectionName}]] to be an array of sections.`)
    return null
  }
  const result = sections.map((section) =>
    parseConfigSection(
      { [sectionName]: section },
      sectionName,
      mandatoryKeys,
      optionalKeys,
      outWarnings,
      outErrors
    )
  )
  if (result.some((r) => r === null)) {
    return null
  }
  return result as Record<string, unknown>[]
}

export function checkMetadataLanguage(
  parsedConfigSection: any,
  outWarnings: string[]
) {
  const lang2 = toLang2(parsedConfigSection.metadata_language.toLowerCase())
  if (lang2?.length !== 2) {
    outWarnings.push(
      `In the [global] section: metadata_language = "${parsedConfigSection.metadata_language}" is not a recognized ISO 639 language code`
    )
  }
  return parsedConfigSection
}

export function checkNewRecordDefaultLanguage(
  parsedConfigSection: any,
  outWarnings: string[]
) {
  const lang2 = toLang2(
    parsedConfigSection.new_record_default_language.toLowerCase()
  )
  if (!(lang2 in LANG_2_TO_3_MAPPER)) {
    outWarnings.push(
      `In the [editing] section: new_record_default_language = "${parsedConfigSection.new_record_default_language}" is not a recognized ISO 639 language code`
    )
    return {
      ...parsedConfigSection,
      new_record_default_language: undefined,
    }
  }
  return {
    ...parsedConfigSection,
    new_record_default_language: lang2,
  }
}

export function checkNewRecordStandard(
  parsedConfigSection: any,
  outWarnings: string[]
) {
  const standard = parsedConfigSection.new_record_standard
  const normalizedStandard =
    typeof standard === 'string' ? standard.trim().toLowerCase() : null

  if (
    normalizedStandard === 'iso19139' ||
    normalizedStandard === 'iso19115-3'
  ) {
    return {
      ...parsedConfigSection,
      new_record_standard: normalizedStandard,
    }
  }

  outWarnings.push(
    `In the [editing] section: new_record_standard = "${standard}" is not a supported metadata standard`
  )
  return {
    ...parsedConfigSection,
    new_record_standard: undefined,
  }
}
