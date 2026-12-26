import chroma from 'chroma-js'
import { ThemeService } from './theme.service'

function getCssVars() {
  const style = document.documentElement.style
  return new Array(style.length)
    .fill(0)
    .map((v, i) => style.item(i))
    .reduce(
      (prev, curr) => ({ ...prev, [curr]: style.getPropertyValue(curr) }),
      {}
    )
}

describe('ThemeService', () => {
  describe('#applyCssVariables', () => {
    describe('setting only colors', () => {
      beforeEach(() => {
        ThemeService.applyCssVariables('red', 'green', 'blue', 'white')
      })
      it('sets css variables with interpolated values for colors', () => {
        expect(getCssVars()).toEqual({
          '--color-background': 'rgb(255 255 255)',
          '--color-gray-100': 'rgb(242 242 255)',
          '--color-gray-200': 'rgb(228 228 255)',
          '--color-gray-300': 'rgb(213 213 255)',
          '--color-gray-400': 'rgb(198 198 255)',
          '--color-gray-50': 'rgb(249 249 255)',
          '--color-gray-500': 'rgb(180 180 255)',
          '--color-gray-600': 'rgb(161 161 255)',
          '--color-gray-700': 'rgb(140 140 255)',
          '--color-gray-800': 'rgb(114 114 255)',
          '--color-gray-900': 'rgb(81 81 255)',
          '--color-gray-950': 'rgb(57 57 255)',
          '--color-main': 'rgb(0 0 255)',
          '--color-primary': 'rgb(255 0 0)',
          '--color-primary-black': 'rgb(42 16 5)',
          '--color-primary-darker': 'rgb(173 26 10)',
          '--color-primary-darkest': 'rgb(98 25 12)',
          '--color-primary-lighter': 'rgb(255 115 82)',
          '--color-primary-lightest': 'rgb(255 178 153)',
          '--color-primary-white': 'rgb(255 226 216)',
          '--color-raw-primary': '255 0 0',
          '--color-raw-secondary': '0 128 0',
          '--color-secondary': 'rgb(0 128 0)',
          '--color-secondary-black': 'rgb(13 24 7)',
          '--color-secondary-darker': 'rgb(20 89 12)',
          '--color-secondary-darkest': 'rgb(20 52 14)',
          '--color-secondary-lighter': 'rgb(102 166 86)',
          '--color-secondary-lightest': 'rgb(169 204 156)',
          '--color-secondary-white': 'rgb(223 236 217)',
        })
      })
    })
    describe('readable grays', () => {
      const cssColor = (name: string) =>
        document.documentElement.style.getPropertyValue(`--color-${name}`)
      describe('with the default theme', () => {
        beforeEach(() => {
          ThemeService.applyCssVariables(
            '#c82850',
            '#001638',
            '#555',
            '#fdfbff'
          )
        })
        it('keeps the usual gray ramp', () => {
          expect(cssColor('gray-800')).toBe('rgb(136 136 137)')
          expect(cssColor('gray-900')).toBe('rgb(114 113 114)')
          expect(cssColor('gray-950')).toBe('rgb(100 100 101)')
        })
      })
      describe('when the gray ramp is too light for text', () => {
        beforeEach(() => {
          ThemeService.applyCssVariables('red', 'green', '#666', 'white')
        })
        it('darkens gray-900 and gray-950 until they reach 4.5:1', () => {
          for (const name of ['gray-900', 'gray-950']) {
            const color = cssColor(name)
            expect(chroma.contrast(color, 'white')).toBeGreaterThanOrEqual(4.5)
            expect(chroma.contrast(color, 'white')).toBeLessThan(
              chroma.contrast('#666', 'white')
            )
          }
        })
      })
      describe('when the gray ramp is too light for borders and icons', () => {
        beforeEach(() => {
          ThemeService.applyCssVariables('red', 'green', '#888', 'white')
        })
        it('darkens gray-800 until it reaches 3:1', () => {
          const color = cssColor('gray-800')
          expect(chroma.contrast(color, 'white')).toBeGreaterThanOrEqual(3)
          expect(chroma.contrast(color, 'white')).toBeLessThan(
            chroma.contrast('#888', 'white')
          )
        })
      })
      describe('when the main color itself is too light', () => {
        beforeEach(() => {
          ThemeService.applyCssVariables('red', 'green', '#999', 'white')
        })
        it('uses the main color', () => {
          expect(cssColor('gray-900')).toBe('rgb(153 153 153)')
          expect(cssColor('gray-950')).toBe('rgb(153 153 153)')
        })
      })
    })
    describe('setting colors and fonts', () => {
      beforeEach(() => {
        ThemeService.applyCssVariables(
          'red',
          'green',
          'blue',
          'white',
          '"Font1", font2, sans-serif',
          '"Font3", font4, serif'
        )
      })
      it('sets css variables with colors and fonts', () => {
        expect(getCssVars()).toMatchObject({
          '--color-background': 'rgb(255 255 255)',
          '--color-main': 'rgb(0 0 255)',
          '--color-primary': 'rgb(255 0 0)',
          '--color-secondary': 'rgb(0 128 0)',
          '--font-family-main': '"Font1", font2, sans-serif',
          '--font-family-title': '"Font3", font4, serif',
        })
      })
    })
  })

  describe('#generateLabelColor', () => {
    it('generates different color for different labels', () => {
      const color1 = ThemeService.generateLabelColor('label1', 1, 0.5)
      const color2 = ThemeService.generateLabelColor('label2', 1, 0.5)
      expect(color1).not.toEqual(color2)
    })
    it('always generates the same color for the same label', () => {
      const color1 = ThemeService.generateLabelColor('label1', 1, 0.5)
      const color2 = ThemeService.generateLabelColor('label1', 1, 0.5)
      expect(color1).toEqual(color2)
    })
  })
})
