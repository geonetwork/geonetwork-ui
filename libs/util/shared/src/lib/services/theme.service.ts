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
    fontsStylesheetUrl?: string,
    doc: Document = document
  ) {
    const applyColor = (name: string, color, includeRawValues?: boolean) => {
      doc.documentElement.style.setProperty(`--color-${name}`, color.css())
      if (includeRawValues) {
        doc.documentElement.style.setProperty(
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
    applyColor('gray-900', scale(0.9))
    applyColor('gray-950', scale(0.95))

    if (mainFont) {
      doc.documentElement.style.setProperty(`--font-family-main`, mainFont)
    }
    if (titleFont) {
      doc.documentElement.style.setProperty(`--font-family-title`, titleFont)
    }

    // the server may have added the stylesheet already
    if (
      fontsStylesheetUrl &&
      !doc.head.querySelector(`link[href="${fontsStylesheetUrl}"]`)
    ) {
      const link = doc.createElement('link')
      link.href = fontsStylesheetUrl
      link.rel = 'stylesheet'
      link.type = 'text/css'
      doc.head.appendChild(link)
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

  static setFavicon(faviconPath: string, doc: Document = document): void {
    const link =
      doc.querySelector("link[rel*='icon']") || doc.createElement('link')
    link['rel'] = 'icon'
    link['href'] = faviconPath
    doc.getElementsByTagName('head')[0].appendChild(link)
  }
}
