export function dropEmptyTranslations(translations) {
  // filter out empty keys: this should let us fallback on the default lang or
  // untranslated key, instead of having a blank space
  return Object.fromEntries(
    Object.entries<string>(translations).filter(
      ([, translation]) => translation.trim().length
    )
  )
}
