import baseConfig, { angularConfig } from '../../eslint.config.mjs'

export default [
  ...baseConfig,
  ...angularConfig({
    directivePrefix: 'mapViewer',
    componentPrefix: 'map-viewer',
  }),
]
