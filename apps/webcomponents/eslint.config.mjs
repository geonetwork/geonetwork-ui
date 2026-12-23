import baseConfig, { angularConfig } from '../../eslint.config.mjs'
import pluginCypress from 'eslint-plugin-cypress'

export default [
  ...baseConfig,
  pluginCypress.configs.recommended,
  ...angularConfig({ directivePrefix: 'wc', componentPrefix: 'wc' }),
]
