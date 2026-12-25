/**
 * Prints the e2e jobs to run in the CI, as a GitHub Actions matrix.
 *
 * Pull requests are only tested against the oldest and the most recent versions
 * of GeoNetwork, to save time; the main branch is tested against all of them.
 *
 * Usage: node tools/e2e/ci-matrix.mjs <affected projects, comma-separated> [--all-versions]
 */

// note: these versions are chosen to cover both the oldest and most recent in a certain range (4.2.x and 4.4.x)
const GEONETWORK_VERSIONS = ['4.2.2', '4.2.5', '4.2.18', '4.4.0', '4.4.13']

const SUITES = [
  { app: 'datahub', project: 'datahub-e2e' },
  {
    app: 'metadata-editor',
    project: 'metadata-editor-e2e',
    unsupportedVersions: ['4.2.2'], // metadata-editor requires v4.2.5+
  },
  { app: 'webcomponents', project: 'webcomponents' },
]

const affectedProjects = (process.argv[2] ?? '').split(',')
const allVersions = process.argv.includes('--all-versions')

const jobs = SUITES.filter(({ project }) =>
  affectedProjects.includes(project)
).flatMap(({ app, unsupportedVersions = [] }) => {
  const versions = GEONETWORK_VERSIONS.filter(
    (version) => !unsupportedVersions.includes(version)
  )
  return (allVersions ? versions : [versions.at(0), versions.at(-1)]).map(
    (geonetwork_version) => ({ app, geonetwork_version })
  )
})

console.log(JSON.stringify(jobs))
