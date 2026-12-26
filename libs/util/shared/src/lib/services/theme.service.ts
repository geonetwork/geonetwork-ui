import { Injectable } from '@angular/core'
import chroma from 'chroma-js'

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  // FIXME: this shouldn't be necessary, the app config should be read instead, to remove
  static getColor(name: string) {
    return document.documentElement.style.getPropertyValue(`--color-${name}`)
  }

  static applyCssVariables(
    primaryColor: string,
    secondaryColor: string,
    mainColor: string,
    backgroundColor: string,
    mainFont?: string,
    titleFont?: string,
    fontsStylesheetUrl?: string
  ) {
    const applyColor = (name: string, color, includeRawValues?: boolean) => {
      document.documentElement.style.setProperty(`--color-${name}`, color.css())
      if (includeRawValues) {
        document.documentElement.style.setProperty(
          `--color-raw-${name}`,
          color.css().replace(/^rgba?\((.*)\)/, '$1')
        )
      }
    }

    const black = chroma('black')
    const white = chroma('white')
    applyColor('primary', chroma(primaryColor), true)
    applyColor(
      'primary-lighter',
      chroma.scale([primaryColor, white]).mode('lab')(0.3)
    )
    applyColor(
      'primary-lightest',
      chroma.scale([primaryColor, white]).mode('lab')(0.6)
    )
    applyColor(
      'primary-white',
      chroma.scale([primaryColor, white]).mode('lab')(0.85)
    )
    applyColor(
      'primary-darker',
      chroma.scale([primaryColor, black]).mode('lab')(0.3)
    )
    applyColor(
      'primary-darkest',
      chroma.scale([primaryColor, black]).mode('lab')(0.6)
    )
    applyColor(
      'primary-black',
      chroma.scale([primaryColor, black]).mode('lab')(0.85)
    )
    applyColor('secondary', chroma(secondaryColor), true)
    applyColor(
      'secondary-lighter',
      chroma.scale([secondaryColor, white]).mode('lab')(0.3)
    )
    applyColor(
      'secondary-lightest',
      chroma.scale([secondaryColor, white]).mode('lab')(0.6)
    )
    applyColor(
      'secondary-white',
      chroma.scale([secondaryColor, white]).mode('lab')(0.85)
    )
    applyColor(
      'secondary-darker',
      chroma.scale([secondaryColor, black]).mode('lab')(0.3)
    )
    applyColor(
      'secondary-darkest',
      chroma.scale([secondaryColor, black]).mode('lab')(0.6)
    )
    applyColor(
      'secondary-black',
      chroma.scale([secondaryColor, black]).mode('lab')(0.85)
    )
    applyColor('main', chroma(mainColor))
    applyColor('background', chroma(backgroundColor))

    const scale = chroma.scale([backgroundColor, mainColor]).mode('lrgb')
    applyColor('gray-50', scale(0.05))
    applyColor('gray-100', scale(0.1))
    applyColor('gray-200', scale(0.2))
    applyColor('gray-300', scale(0.3))
    applyColor('gray-400', scale(0.4))
    applyColor('gray-500', scale(0.5))
    applyColor('gray-600', scale(0.6))
    applyColor('gray-700', scale(0.7))
    applyColor('gray-800', scale(0.8))
    // the darkest grays are used for text and behind white text: they are
    // moved towards the main color until they reach a contrast ratio of 4.5:1
    // with white and with the background (WCAG 1.4.3), unless the main color
    // itself does not reach it
    const readableGray = (ratio: number) => {
      let t = ratio
      while (
        t < 1 &&
        (chroma.contrast(scale(t), white) < 4.5 ||
          chroma.contrast(scale(t), backgroundColor) < 4.5)
      ) {
        t = Math.min(1, t + 0.01)
      }
      return scale(t)
    }
    applyColor('gray-900', readableGray(0.9))
    applyColor('gray-950', readableGray(0.95))

    if (mainFont) {
      document.documentElement.style.setProperty(`--font-family-main`, mainFont)
    }
    if (titleFont) {
      document.documentElement.style.setProperty(
        `--font-family-title`,
        titleFont
      )
    }

    if (fontsStylesheetUrl) {
      const link = document.createElement('link')
      link.href = fontsStylesheetUrl
      link.rel = 'stylesheet'
      link.type = 'text/css'
      document.head.append(link)
    }
  }

  static generateLabelColor(
    label: string,
    saturation: number,
    lightness: number
  ): string {
    let hue = 0
    for (let i = 0; i < label.length; i++) {
      hue += label.charCodeAt(i)
    }
    return chroma.hsl(hue % 360, saturation, lightness).css()
  }

  static setFavicon(faviconPath: string): void {
    const link =
      document.querySelector("link[rel*='icon']") ||
      document.createElement('link')
    link['rel'] = 'icon'
    link['href'] = faviconPath
    document.getElementsByTagName('head')[0].appendChild(link)
  }
}
