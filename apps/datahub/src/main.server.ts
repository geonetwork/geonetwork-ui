import {
  BootstrapContext,
  bootstrapApplication,
} from '@angular/platform-browser'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadAppConfigFromText } from '@geonetwork-ui/util/app-config'
import { AppComponent } from './app/app.component'
import { config } from './app/app.config.server'

/**
 * The configuration file is read once from the disk, where the Docker image puts it:
 * - `GN_UI_CONFIG_FILE` environment variable, if set;
 * - next to the browser files, as served to the browser;
 * - `conf/default.toml` of the workspace, during the build and the dev server.
 */
function findConfigFile(): string {
  const serverDir = dirname(fileURLToPath(import.meta.url))
  const candidates = [
    process.env['GN_UI_CONFIG_FILE'],
    join(serverDir, '../browser/assets/configuration/default.toml'),
    join(process.cwd(), 'conf/default.toml'),
  ].filter(Boolean)
  const found = candidates.find((path) => existsSync(path))
  if (!found) {
    throw new Error(
      `[geonetwork-ui] No configuration file found in: ${candidates.join(', ')}`
    )
  }
  return found
}

let configLoaded = false
function loadConfigOnce() {
  if (configLoaded) return
  const path = findConfigFile()
  console.log(`[geonetwork-ui] Loading application configuration from ${path}`)
  loadAppConfigFromText(readFileSync(path, 'utf-8'))
  configLoaded = true
}

const bootstrap = (context: BootstrapContext) => {
  loadConfigOnce()
  return bootstrapApplication(AppComponent, config, context)
}

export default bootstrap
