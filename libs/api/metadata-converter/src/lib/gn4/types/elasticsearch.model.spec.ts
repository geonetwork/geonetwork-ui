import { categoryToFlag, flagToCategory } from './elasticsearch.model'

describe('record flag categories', () => {
  describe('flagToCategory', () => {
    it('prefixes the flag name', () => {
      expect(flagToCategory('IS_REFERENCE_DATASET')).toBe(
        'geonetwork-ui-flag:IS_REFERENCE_DATASET'
      )
    })
  })
  describe('categoryToFlag', () => {
    it('returns the flag name of a flag category', () => {
      expect(categoryToFlag('geonetwork-ui-flag:IS_REFERENCE_DATASET')).toBe(
        'IS_REFERENCE_DATASET'
      )
    })
    it('returns null for a category which is not a flag', () => {
      expect(categoryToFlag('datasets')).toBeNull()
      expect(
        categoryToFlag('xgeonetwork-ui-flag:IS_REFERENCE_DATASET')
      ).toBeNull()
    })
    it('returns an empty flag name for the bare prefix', () => {
      expect(categoryToFlag('geonetwork-ui-flag:')).toBe('')
    })
  })
})
