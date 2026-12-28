import { shallowRef } from 'vue'

const WEBSITE_URL = 'https://geonetwork.github.io/geonetwork-ui'
const RELEASES_URL = 'https://github.com/geonetwork/geonetwork-ui/releases'

export const STABLE_URL = `${WEBSITE_URL}/stable`
const DEVELOPMENT_URL = `${WEBSITE_URL}/main`

/**
 * Released versions available on the website, newest first; empty until they are loaded.
 * There is one per minor version (see `deploy.yml`).
 */
export const releasedVersions = shallowRef<string[]>([])

/**
 * The pages of a version are not rebuilt when a newer one is released, so they cannot contain
 * the list of versions: it is read from a file shared by all of them, written by `deploy.yml`.
 */
export async function loadReleasedVersions() {
  try {
    const response = await fetch(`${WEBSITE_URL}/versions.json`)
    if (response.ok) releasedVersions.value = await response.json()
  } catch (e) {
    console.warn('The list of versions could not be loaded', e)
  }
}

/** e.g. "2.11" for "2.11.1"; this is also the directory of that version on the website */
export function getMinorVersion(version: string) {
  return version.split('.').slice(0, 2).join('.')
}

/** Without any version, i.e. when the list is not available, the stable version is still there */
export function getWebsites([newest, ...olderVersions]: string[]) {
  return [
    {
      name: newest ? `${newest} (stable)` : 'Stable version',
      url: STABLE_URL,
      releaseNotes: newest ? `${RELEASES_URL}/tag/v${newest}` : RELEASES_URL,
    },
    ...olderVersions.map((version) => ({
      name: version,
      url: `${WEBSITE_URL}/${getMinorVersion(version)}`,
      releaseNotes: `${RELEASES_URL}/tag/v${version}`,
    })),
    { name: 'Development version', url: DEVELOPMENT_URL },
  ]
}

/**
 * When another version is chosen in the menu, stays on the page being read if that version has it.
 * Otherwise the link is followed as is: it leads to the home page.
 */
export async function onVersionClick(event: MouseEvent, base: string) {
  const link = (event.target as Element).closest<HTMLAnchorElement>('.VPNav a')
  const isVersion = getWebsites(releasedVersions.value).some(
    ({ url }) => link?.href === `${url}/docs/`
  )
  const opensNewTab = event.ctrlKey || event.metaKey || event.shiftKey
  if (!isVersion || opensNewTab) return

  event.preventDefault()
  const samePage = link.href + location.pathname.slice(base.length)
  const exists = await fetch(samePage, { method: 'HEAD' }).then(
    (response) => response.ok,
    () => false
  )
  location.href = exists ? samePage + location.hash : link.href
}

export function getVersionMenu(
  { version, directory }: { version: string; directory: string },
  versions: string[]
) {
  return {
    text: `Version ${version}`,
    items: [
      ...getWebsites(versions).map(({ name, url }) => ({
        text: name,
        link: `${url}/docs/`,
        target: '_self',
        noIcon: true,
      })),
      { text: 'All versions', link: '/guide/versions' },
      {
        text: `Storybook (${version})`,
        link: `${WEBSITE_URL}/${directory}/storybook/demo/`,
      },
      { text: 'Release notes', link: RELEASES_URL },
    ],
  }
}
