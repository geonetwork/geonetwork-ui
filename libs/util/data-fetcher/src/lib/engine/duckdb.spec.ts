import { Engine } from './duckdb'

describe('Engine', () => {
  let engine: Engine

  beforeEach(async () => {
    engine = await new Engine().isReady()
  })
  afterEach(() => {
    engine.close()
  })

  describe('#loadSpatial', () => {
    async function isSpatialLoaded() {
      const [extension] = await engine.queryItems(
        "SELECT loaded FROM duckdb_extensions() WHERE extension_name = 'spatial'"
      )
      return extension.properties['loaded']
    }

    it('loads the spatial extension when asked, only once', async () => {
      expect(await isSpatialLoaded()).toBe(false)

      const loading = engine.loadSpatial()
      expect(engine.loadSpatial()).toBe(loading)
      await loading

      expect(await isSpatialLoaded()).toBe(true)
    })
  })
})
