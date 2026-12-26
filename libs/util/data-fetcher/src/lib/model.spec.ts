import { FetchError, readDatasetError } from './model'

describe('readDatasetError', () => {
  beforeEach(() => {
    jest.spyOn(console, 'warn').mockImplementation(() => undefined)
  })

  it('describes an error of the data fetcher by its type', () => {
    expect(readDatasetError(FetchError.http(404))).toEqual({
      key: 'dataset.error.http',
      params: { info: '404' },
    })
    expect(console.warn).toHaveBeenCalledWith(
      'An error happened in the data fetcher, type: http, info: 404'
    )
  })
  it('uses the message of any other error', () => {
    expect(readDatasetError(new Error('some.key'))).toEqual({ key: 'some.key' })
  })
  it('uses a translation key as it is', () => {
    expect(readDatasetError('some.key')).toEqual({ key: 'some.key' })
    expect(console.warn).toHaveBeenCalledWith('some.key')
  })
})
