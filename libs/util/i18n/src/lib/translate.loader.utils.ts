export function dropEmptyTranslations(
  translations: Record<string, string>
): Record<string, string> {
  // filter out empty keys: this should let us fallback on the default lang or
  // untranslated key, instead of having a blank space
  return Object.fromEntries(
    Object.entries(translations).filter(
      ([, translation]) => translation.trim().length
    )
  )
}
