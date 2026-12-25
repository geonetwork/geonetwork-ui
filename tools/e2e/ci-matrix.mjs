/**
 * Prints the e2e jobs to run in the CI, as a GitHub Actions matrix.
 *
 * Pull requests are only tested against the oldest and the most recent versions
 * of GeoNetwork, to save time; the main branch is tested against all of them.
 *
 * The biggest suites are split in two jobs: the specs of one folder, and all the
 * other ones.
 *
 * Usage: node tools/e2e/ci-matrix.mjs <affected projects, comma-separated> [--all-versions]
 */
import { readdirSync } from 'node:fs'

// note: these versions are chosen to cover both the oldest and most recent in a certain range (4.2.x and 4.4.x)
const GEONETWORK_VERSIONS = ['4.2.2', '4.2.5', '4.2.18', '4.4.0', '4.4.13']

const SUITES = [
  { app: 'datahub', project: 'datahub-e2e', splitFolder: 'dataset' },
  {
    app: 'metadata-editor',
    project: 'metadata-editor-e2e',
    splitFolder: 'edit',
    unsupportedVersions: ['4.2.2'], // metadata-editor requires v4.2.5+
  },
  { app: 'webcomponents', project: 'webcomponents' },
  {
    app: 'metadata-converter',
    project: 'metadata-converter-e2e',
    withoutGeonetwork: true,
  },
]

function splitSpecs(project, folder) {
  const entries = readdirSync(`apps/${project}/src/e2e`, {
    withFileTypes: true,
  })
  if (!entries.some(({ name }) => name === folder)) {
    throw new Error(`There is no "${folder}" folder in the specs of ${project}`)
  }
  const toSpecs = (entries) =>
    entries
      .map(
        (entry) =>
          `src/e2e/${entry.name}${entry.isDirectory() ? '/**/*.cy.ts' : ''}`
      )
      .join(',')
  return [
    {
      part: folder,
      specs: toSpecs(entries.filter(({ name }) => name === folder)),
    },
    {
      part: 'others',
      specs: toSpecs(entries.filter(({ name }) => name !== folder)),
    },
  ]
}

const affectedProjects = (process.argv[2] ?? '').split(',')
const allVersions = process.argv.includes('--all-versions')

const jobs = SUITES.filter(({ project }) =>
  affectedProjects.includes(project)
).flatMap(
  ({
    app,
    project,
    splitFolder,
    unsupportedVersions = [],
    withoutGeonetwork,
  }) => {
    const parts = splitFolder
      ? splitSpecs(project, splitFolder)
      : [{ part: 'all', specs: 'src/e2e/**/*.cy.ts' }]
    if (withoutGeonetwork) {
      return parts.map((part) => ({ app, geonetwork_version: 'none', ...part }))
    }
    const versions = GEONETWORK_VERSIONS.filter(
      (version) => !unsupportedVersions.includes(version)
    )
    return (allVersions ? versions : [versions.at(0), versions.at(-1)]).flatMap(
      (geonetwork_version) =>
        parts.map((part) => ({ app, geonetwork_version, ...part }))
    )
  }
)

console.log(JSON.stringify(jobs))
