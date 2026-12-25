import type { AxeResults, RunOptions } from 'axe-core'

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    interface Chainable<Subject> {
      /**
       * Checks the current page against the WCAG 2.1 AA rules, see
       * https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md
       * @param knownIssues Rules already broken by the page, which are only
       *   logged; these should be removed from the test once they are fixed
       */
      checkAccessibility(knownIssues?: string[]): void
    }
  }
}

const RULES = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']

Cypress.Commands.add('checkAccessibility', (knownIssues: string[] = []) => {
  cy.readFile('../../node_modules/axe-core/axe.min.js', { log: false })
    .then((source) =>
      cy.window({ log: false }).then((win) => {
        win.eval(source)
        const { axe } = win as unknown as {
          axe: {
            run(context: Document, options: RunOptions): Promise<AxeResults>
          }
        }
        return axe.run(win.document, {
          runOnly: RULES,
          resultTypes: ['violations'],
        })
      })
    )
    .then(({ violations }) => {
      violations.forEach(({ id, impact, help, nodes }) =>
        cy.log(`${id} (${impact}, ${nodes.length} elements): ${help}`)
      )
      const newIssues = violations
        .filter(({ id }) => !knownIssues.includes(id))
        .map(({ id, help, nodes }) => `${id} (${help}): ${nodes[0].html}`)
      expect(newIssues.join('\n'), 'new accessibility issues').to.equal('')
    })
})

export {}
