declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    interface Chainable<Subject> {
      /**
       * Names a step of the test in the Cypress log, to know which one failed
       */
      step(description: string): void
    }
  }
}

Cypress.Commands.add('step', (description: string) => {
  cy.log(`**${description}**`)
})

export {}
