// https://vitepress.dev/guide/custom-theme
import { useData } from 'vitepress'
import { h, onMounted } from 'vue'
import Theme from 'vitepress/theme'
import VersionBanner from './VersionBanner.vue'
import {
  getVersionMenu,
  loadReleasedVersions,
  onVersionClick,
  releasedVersions,
} from '../versions'
import './style.css'

export default {
  extends: Theme,
  Layout: {
    setup() {
      const { site } = useData()
      const onClick = (event) => onVersionClick(event, site.value.base)
      onMounted(loadReleasedVersions)
      return () =>
        h(
          Theme.Layout,
          { onClick },
          {
            // https://vitepress.dev/guide/extending-default-theme#layout-slots
            'doc-before': () => h(VersionBanner),
            'home-hero-before': () =>
              h(VersionBanner, { style: 'margin: 24px' }),
          }
        )
    },
  },
  enhanceApp({ siteData }) {
    // The version menu (the last one, see `config.ts`) is updated once the list of versions is loaded.
    // `siteData` itself must not change at that time: VitePress would write the title of the page again.
    const { themeConfig } = siteData.value
    const versionMenu = {
      ...themeConfig.nav.at(-1),
      get items() {
        return getVersionMenu(themeConfig, releasedVersions.value).items
      },
    }
    siteData.value = {
      ...siteData.value,
      themeConfig: {
        ...themeConfig,
        nav: [...themeConfig.nav.slice(0, -1), versionMenu],
      },
    }
  },
}
