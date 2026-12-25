const RECORD = 'accroche_velos'

const setUserFeedbacksEnabled = (enabled: boolean) => {
  cy.login()
  cy.setUserFeedbacksEnabled(enabled)
  cy.signOut()
}

describe('dataset: user feedbacks', () => {
  after(() => setUserFeedbacksEnabled(true))

  describe('when enabled', () => {
    beforeEach(() => setUserFeedbacksEnabled(true))

    it('should sort the comments and ask an anonymous user to log in', () => {
      cy.visit(`/dataset/${RECORD}`)
      cy.get('datahub-record-user-feedbacks').as('userFeedback')

      cy.step('should sort comments')
      cy.get('gn-ui-user-feedback-item')
        .find('[data-cy="commentText"]')
        .first()
        .then((div) => {
          const firstCommentBeforeSort = div.text().trim()
          cy.get('@userFeedback')
            .find('gn-ui-dropdown-selector')
            .openDropdown()
            .children('button')
            .eq(1)
            .click()

          cy.get('gn-ui-user-feedback-item')
            .find('[data-cy="commentText"]')
            .first()
            .invoke('text')
            .invoke('trim')
            .should('not.eq', firstCommentBeforeSort)
        })

      cy.step("shouldn't be able to comment")
      cy.get('datahub-record-user-feedbacks')
        .find('gn-ui-text-area')
        .should('not.exist')
    })

    it('should let a logged in user comment and answer', () => {
      cy.login()
      cy.visit(`/dataset/${RECORD}`)

      cy.step('should publish a comment')
      cy.get('datahub-record-user-feedbacks')
        .find('gn-ui-text-area')
        .first()
        .should('exist')
        .type('Something')

      cy.get('datahub-record-user-feedbacks')
        .find('gn-ui-button')
        .eq(1)
        .should('exist')

      cy.step('should answer to a comment')
      cy.get('gn-ui-user-feedback-item')
        .find('gn-ui-text-area')
        .first()
        .should('exist')
        .type('Something')

      cy.get('gn-ui-user-feedback-item')
        .find('gn-ui-button')
        .eq(0)
        .should('exist')
    })
  })
  describe('when disabled', () => {
    beforeEach(() => setUserFeedbacksEnabled(false))

    it('should not display the section', () => {
      cy.visit(`/dataset/${RECORD}`)
      cy.get('datahub-record-user-feedbacks').should('not.exist')
    })
  })
})
