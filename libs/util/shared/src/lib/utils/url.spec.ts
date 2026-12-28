import { removeSearchParams, replaceUrlPlaceholder } from './url'

describe('URL utils', () => {
  describe('removeSearchParams', () => {
    it('removes given search params in a case insensitive way', () => {
      expect(
        removeSearchParams(
          'http://my.org/abc/?arg0=1234&arg1=aaa&Arg1=111&ARG2=&aRG3=fff&arg4=5678',
          ['ARG1', 'arg2', 'arg3']
        )
      ).toEqual('http://my.org/abc/?arg0=1234&arg4=5678')
    })
  })
  describe('replaceUrlPlaceholder', () => {
    const value = 'http://my.org/search?q=bike&org=$&'
    it('encodes the value when it is in the search params', () => {
      const url = replaceUrlPlaceholder(
        '/login?lang=fr&redirect=${current_url}',
        '${current_url}',
        value
      )
      expect(new URL(url, 'http://my.org').searchParams.get('redirect')).toBe(
        value
      )
    })
    it('keeps the value as is elsewhere in the URL', () => {
      expect(
        replaceUrlPlaceholder('${current_url}&login', '${current_url}', value)
      ).toBe('http://my.org/search?q=bike&org=$&&login')
    })
    it('does not change a URL without the placeholder', () => {
      expect(
        replaceUrlPlaceholder('/login?lang=fr', '${current_url}', value)
      ).toBe('/login?lang=fr')
    })
  })
})
