import { defineConfigWithTheme, type DefaultTheme } from 'vitepress'
import {
  GEONETWORK_UI_TAG_NAME,
  GEONETWORK_UI_VERSION,
} from '../../libs/util/shared/src/lib/gn-ui-version'
import {
  getStandaloneSearchSamples,
  getWebcomponentSamples,
} from './load-webcomponent-samples'
import { getMinorVersion, getVersionMenu, STABLE_URL } from './versions'

const isRelease = GEONETWORK_UI_TAG_NAME === `v${GEONETWORK_UI_VERSION}`

// read by the theme
const versionInfo = {
  version: GEONETWORK_UI_VERSION,
  isRelease,
  // directory of the website; a development version is in the directory of its branch
  directory: isRelease
    ? getMinorVersion(GEONETWORK_UI_VERSION)
    : GEONETWORK_UI_TAG_NAME,
}

// https://vitepress.dev/reference/site-config
export default async () => {
  return defineConfigWithTheme<DefaultTheme.Config & typeof versionInfo>({
    vue: {
      template: {
        compilerOptions: {
          isCustomElement: (tag) => tag.startsWith('gn-'),
        },
      },
    },
    markdown: {
      config: (md) => {
        // links to the source code point to the version being documented
        const normalizeLink = md.normalizeLink
        md.normalizeLink = (url) =>
          normalizeLink(
            url.replace(
              /^(https:\/\/github\.com\/geonetwork\/geonetwork-ui\/(?:tree|blob))\/main\//,
              `$1/${GEONETWORK_UI_TAG_NAME}/`
            )
          )
        // the code to copy uses the Web Components of the version being documented; in a development
        // version it keeps the released version written in the page
        if (isRelease) {
          md.core.ruler.before(
            'normalize',
            'web-components-version',
            (state) => {
              state.src = state.src.replace(
                /(wc-dist-|\?v=)v\d+\.\d+\.\d+/g,
                `$1${GEONETWORK_UI_TAG_NAME}`
              )
            }
          )
        }
      },
    },
    title: 'GeoNetwork-UI',
    description: 'Documentation of various aspects of the project',
    themeConfig: {
      // https://vitepress.dev/reference/default-theme-config
      nav: [
        { text: 'Guides', link: '/guide/introduction', activeMatch: '/guide/' },
        {
          text: 'For Developers',
          link: '/developers/architecture-overview',
          activeMatch: '/developers/',
        },
        { text: 'Applications', link: '/apps/datahub', activeMatch: '/apps/' },
        {
          text: 'Web Components',
          link: '/webcomponents/',
          activeMatch: '/webcomponents/',
        },
        // must stay last: it is replaced in `theme/index.ts` once the list of versions is loaded
        getVersionMenu(versionInfo, []),
      ],

      ...versionInfo,

      sidebar: {
        '/guide/': sidebarGuides(),
        '/developers/': sidebarForDevelopers(),
        '/apps/': sidebarApps(),
        '/webcomponents/': await sidebarWebcomponents(),
      },

      socialLinks: [
        { icon: 'github', link: 'https://github.com/geonetwork/geonetwork-ui' },
      ],

      footer: {
        message: 'Released under the GPL-2.0 license.',
        copyright: 'Copyright © 2020-present GeoNetwork',
      },

      search: {
        provider: 'local',
      },
    },

    ignoreDeadLinks: 'localhostLinks',

    // the same page exists in several versions: search engines should only show the stable one
    transformHead: ({ pageData }) => [
      [
        'link',
        {
          rel: 'canonical',
          href: `${STABLE_URL}/docs/${pageData.relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '.html')}`,
        },
      ],
    ],

    transformPageData: (pageData, { siteConfig }) => {
      // make gn-datahub web component full width
      if (pageData.params?.title?.includes('gn-datahub')) {
        pageData.frontmatter.aside = false
      }
    },
  })
}

function sidebarGuides() {
  return [
    {
      text: 'Guides',
      items: [
        { text: 'Introduction', link: '/guide/introduction' },
        { text: 'Live examples', link: '/guide/live-examples' },
        { text: 'Prerequisites', link: '/guide/prerequisites' },
        { text: 'Run', link: '/guide/run' },
        { text: 'Deploy', link: '/guide/deploy' },
        { text: 'Configure', link: '/guide/configure' },
        { text: 'Theming', link: '/guide/theming' },
        { text: 'Classification system', link: '/guide/record-kind' },
        { text: 'Metadata quality', link: '/guide/metadata-quality' },
        {
          text: 'Source restriction',
          link: '/guide/online-resource-restricted',
        },
        { text: 'Web components', link: '/guide/webcomponents' },
        { text: 'Standalone Search', link: '/guide/standalone-search' },
        { text: 'Custom Applications', link: '/guide/custom-app' },
        { text: 'Troubleshooting', link: '/guide/troubleshooting' },
        { text: 'FAQ', link: '/guide/faq' },
      ],
    },
    {
      text: 'About',
      items: [
        { text: 'Vision', link: '/guide/vision' },
        { text: 'Roadmap', link: '/guide/roadmap' },
        { text: 'Contributors', link: '/guide/contributors' },
        { text: 'Sponsors', link: '/guide/sponsors' },
        { text: 'License', link: '/guide/license' },
        { text: 'Maintenance', link: '/guide/maintenance' },
      ],
    },
    {
      text: 'Reference',
      items: [
        {
          text: 'Supported search fields',
          link: '/guide/search-fields',
        },
        { text: 'Versions', link: '/guide/versions' },
      ],
    },
  ]
}

function sidebarForDevelopers() {
  return [
    {
      text: 'For developers',
      items: [
        {
          text: 'Architecture overview',
          link: '/developers/architecture-overview',
        },
        { text: 'Application configuration', link: '/developers/app-config' },
        { text: 'Coding guidelines', link: '/developers/code-guide' },
        { text: 'Styling guidelines', link: '/developers/styling-guide' },
        { text: 'Caching', link: '/developers/caching' },
        { text: 'Editor draft system', link: '/developers/editor-draft' },
        { text: 'ElasticSearch index', link: '/developers/elasticsearch' },
        { text: 'Internationalization', link: '/developers/i18n' },
        { text: 'Interactive maps', link: '/developers/maps' },
        { text: 'Organizations', link: '/developers/organizations' },
        {
          text: 'Pivot Format',
          link: '/developers/pivot-format',
        },
        { text: 'Routing', link: '/developers/routing' },
        { text: 'State management', link: '/developers/state-management' },
        { text: 'Testing', link: '/developers/testing' },
        { text: 'Writing components', link: '/developers/writing-components' },
      ],
    },
    {
      text: 'Contributing',
      items: [
        {
          text: 'Development environment',
          link: '/developers/dev-environment',
        },
        { text: 'Create a Pull Request', link: '/developers/create-a-pr' },
        { text: 'Versioning', link: '/developers/versioning' },
      ],
    },
  ]
}

function sidebarApps() {
  return [
    {
      text: 'Applications',
      items: [
        { text: 'Datahub - overview', link: '/apps/datahub' },
        {
          text: 'Datahub - sections and fields',
          link: '/apps/datahub-sections-fields',
        },
        { text: 'Metadata Editor', link: '/apps/editor' },
      ],
    },
  ]
}

async function sidebarWebcomponents() {
  const webcomponentsSamples = await getWebcomponentSamples()
  const standaloneSearchSamples = await getStandaloneSearchSamples()
  return [
    {
      text: 'Web Components examples',
      link: '/webcomponents/',
      items: webcomponentsSamples.map(({ slug, title }) => ({
        text: title.replace('<', '&lt;').replace('>', '&gt;'),
        link: `/webcomponents/${slug}`,
      })),
    },
    {
      text: 'Standalone Search examples',
      link: '/webcomponents/standalone-search/',
      items: standaloneSearchSamples.map(({ title, slug }) => ({
        text: title.replace('<', '&lt;').replace('>', '&gt;'),
        link: `/webcomponents/standalone-search/${slug}`,
      })),
    },
  ]
}
