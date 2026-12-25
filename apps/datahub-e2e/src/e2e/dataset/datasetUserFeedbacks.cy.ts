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

    describe('when logged in', () => {
      let recordUuid: string

      before(() => {
        // this version answers with an error to all new comments
        cy.geonetworkVersionMatches('4.2.5').then(function (commentsBug) {
          if (commentsBug) {
            this.skip()
          }
        })
      })

      // GeoNetwork cannot delete a comment on its own if the record has others
      beforeEach(() => {
        cy.editor_createRecordCopy(RECORD).then((uuid) => (recordUuid = uuid))
      })
      afterEach(() => cy.deleteRecord(recordUuid))

      it('should let a user comment and answer', () => {
        cy.visit(`/dataset/${recordUuid}`)

        cy.step('should publish a comment')
        cy.get('datahub-record-user-feedbacks gn-ui-text-area')
          .first()
          .type('Is this up to date?')
        cy.get('datahub-record-user-feedbacks gn-ui-button[title="Publish"]')
          .find('button')
          .click()
        cy.contains('gn-ui-user-feedback-item', 'Is this up to date?').as(
          'comment'
        )
        cy.get('@comment').should('contain.text', 'admin')

        cy.step('should answer to the comment')
        cy.get('@comment').find('gn-ui-text-area').type('Yes it is')
        cy.get('@comment').find('gn-ui-button button').click()
        cy.get('@comment')
          .find('gn-ui-user-feedback-item')
          .should('contain.text', 'Yes it is')

        cy.step('should still display them after a reload')
        cy.reload()
        cy.get('@comment')
          .find('gn-ui-user-feedback-item')
          .should('contain.text', 'Yes it is')
      })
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
