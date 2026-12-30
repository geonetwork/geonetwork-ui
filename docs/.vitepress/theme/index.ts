// https://vitepress.dev/guide/custom-theme
import { h } from 'vue'
import Theme from 'vitepress/theme'
import VersionBanner from './VersionBanner.vue'
import './style.css'

export default {
  extends: Theme,
  Layout: () => {
    return h(Theme.Layout, null, {
      // https://vitepress.dev/guide/extending-default-theme#layout-slots
      'doc-before': () => h(VersionBanner),
      'home-hero-before': () => h(VersionBanner, { style: 'margin: 24px' }),
    })
  },
  enhanceApp({ app, router, siteData }) {
    // ...
  },
}
