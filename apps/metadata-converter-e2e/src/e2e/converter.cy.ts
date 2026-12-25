const RECORD_FILE =
  '../../libs/api/metadata-converter/src/lib/fixtures/generic-dataset.iso19139.xml'

describe('metadata converter', () => {
  beforeEach(() => {
    // the application loads its syntax highlighter from an external server
    cy.intercept('**/highlight.min.js', {
      headers: { 'content-type': 'text/javascript' },
      body: `window.hljs = {
        highlight: (code) => ({ value: code.replaceAll('<', '&lt;') }),
      }`,
    })
  })

  it('should load, convert and edit a record', () => {
    cy.visit('/')
    cy.get('gn-ui-record-output-xml').as('output')
    cy.contains('gn-ui-record-field-simple', 'Title').as('titleField')

    cy.step('should show the content of an ISO 19139 file')
    cy.get('input[type="file"]').selectFile(RECORD_FILE)
    cy.contains('label', 'ISO 19139').should('contain.text', '(native)')
    cy.get('input[type="radio"][value="ISO 19139"]').should('be.checked')
    cy.get('@titleField')
      .find('input')
      .should(
        'have.value',
        'A very interesting dataset (un jeu de données très intéressant)'
      )
    cy.get('@output').should('contain.text', '<gmd:MD_Metadata')

    cy.step('should convert the record to the other formats')
    cy.get('input[type="radio"][value="ISO 19115-3"]').check()
    cy.get('@output').should('contain.text', '<mdb:MD_Metadata')
    cy.get('input[type="radio"][value="DCAT-AP"]').check()
    cy.get('@output').should('contain.text', '<rdf:RDF')
    cy.get('@output').should('contain.text', 'A very interesting dataset')

    cy.step('should update the output when a field is modified')
    cy.get('@titleField').find('input').clear()
    cy.get('@titleField').find('input').type('New title')
    cy.get('@output').should('contain.text', 'New title')
    cy.get('@output').should('not.contain.text', 'A very interesting dataset')
  })
})
