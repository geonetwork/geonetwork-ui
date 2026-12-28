// https://vitepress.dev/guide/custom-theme
import { useData } from 'vitepress'
import { h, onMounted, watch } from 'vue'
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
    // the version menu is the last one, see `config.ts`
    watch(releasedVersions, (versions) => {
      const { themeConfig } = siteData.value
      siteData.value = {
        ...siteData.value,
        themeConfig: {
          ...themeConfig,
          nav: [
            ...themeConfig.nav.slice(0, -1),
            getVersionMenu(themeConfig, versions),
          ],
        },
      }
    })
  },
}
