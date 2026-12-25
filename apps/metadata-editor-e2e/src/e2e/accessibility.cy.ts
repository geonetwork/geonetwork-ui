import '../../../../tools/e2e/accessibility'

const KNOWN_ISSUES = [
  'aria-valid-attr-value',
  'button-name',
  'color-contrast',
  'image-alt',
  'label',
  'link-name',
  'nested-interactive',
]

describe('accessibility', () => {
  let recordUuid: string

  beforeEach(() => {
    cy.editor_createRecordCopy().then((uuid) => (recordUuid = uuid))
  })
  afterEach(() => cy.deleteRecord(recordUuid))

  it('should not add issues to the dashboard and the form', () => {
    cy.visit('/catalog/search')
    cy.get('gn-ui-results-table').should('contain.text', 'Copy of record')
    cy.checkAccessibility(KNOWN_ISSUES)

    cy.visit(`/edit/${recordUuid}`)
    cy.get('gn-ui-form-field[data-cy=abstract] textarea').should(
      'not.have.value',
      ''
    )
    cy.checkAccessibility(KNOWN_ISSUES)
  })
})
