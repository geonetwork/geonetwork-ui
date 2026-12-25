describe('editor form', () => {
  let recordUuid: string

  beforeEach(() => {
    cy.editor_createRecordCopy().then((uuid) => {
      recordUuid = uuid
    })
  })

  afterEach(() => cy.deleteRecord(recordUuid))

  // this saves several changes at once; "cy.editor_wrapPreviousDraft" should be
  // called just before the last one
  const publishAndReload = () => {
    cy.editor_publishAndReload(recordUuid)
    cy.get('@saveStatus').should('eq', 'record_up_to_date')
  }

  beforeEach(() => {
    cy.login('admin', 'admin', false)
    cy.visit(`/edit/${recordUuid}`)

    // aliases
    cy.get('gn-ui-form-field[data-cy=abstract] textarea').as('abstractField')
    cy.get('@abstractField').invoke('val').as('abstractFieldInitialValue')
    cy.get('[data-cy=save-status]')
      .invoke('attr', 'data-cy-value')
      .as('saveStatus')
    cy.get('[data-test=pageSelectorButtons]')
      .find('gn-ui-button')
      .eq(0)
      .as('descriptionPageBtn')
    cy.get('[data-test=pageSelectorButtons]')
      .find('gn-ui-button')
      .eq(1)
      .as('resourcePageBtn')
    cy.get('[data-test=pageSelectorButtons]')
      .find('gn-ui-button')
      .eq(2)
      .as('accessContactPageBtn')
  })

  it('should display the form pages, the save status and the quality panel', () => {
    // opens the first page by default
    cy.get('@accessContactPageBtn').click()
    cy.visit(`/edit/${recordUuid}`)

    cy.get('@abstractField').should('be.visible')

    // form shows correctly
    cy.get('gn-ui-record-form').should('be.visible')
    cy.get('gn-ui-record-form gn-ui-form-field').should('have.length.gt', 0)
    cy.get('@saveStatus').should('eq', 'record_up_to_date')

    // keeps the draft record
    cy.get('@abstractField').clear()
    cy.get('@abstractField').type('modified abstract')
    cy.window()
      .its('localStorage')
      .invoke('getItem', `geonetwork-ui-draft-${recordUuid}`)
      .should('contain', 'modified abstract')

    cy.reload()
    cy.get('@abstractField').invoke('val').should('eq', 'modified abstract')
    cy.get('@saveStatus').should('eq', 'draft_changes_pending')

    cy.clearRecordDrafts()

    cy.get('@saveStatus').should('eq', 'record_up_to_date')
    cy.get('@abstractField')
      .invoke('val')
      .should('contain', 'Cette couche de points reprend les informations')

    /*
     * METADATA QUALITY widget & panel
     */

    cy.step('should toggle the metadata quality panel')
    cy.get('md-editor-top-toolbar').find('gn-ui-button').eq(2).click()
    cy.get('gn-ui-metadata-quality-panel').should('be.visible')
    cy.get('gn-ui-metadata-quality-panel')
      .find('.font-title')
      .should('contain.text', 'Completeness')
    cy.get('md-editor-top-toolbar').find('gn-ui-button').eq(2).click()
    cy.get('gn-ui-metadata-quality-panel').should('not.exist')

    cy.step('should switch between the metadata quality and multilingual panel')
    cy.get('gn-ui-multilingual-panel').should('not.exist')
    cy.get('gn-ui-metadata-quality-panel').should('not.exist')
    cy.get('md-editor-top-toolbar').find('gn-ui-button').eq(2).click()
    cy.get('gn-ui-metadata-quality-panel').should('be.visible')
    cy.get('gn-ui-multilingual-panel').should('not.exist')
    cy.get('md-editor-top-toolbar').find('gn-ui-button').eq(1).click()
    cy.get('gn-ui-multilingual-panel').should('be.visible')
    cy.get('gn-ui-metadata-quality-panel').should('not.exist')
    cy.get('md-editor-top-toolbar').find('gn-ui-button').eq(2).click()
    cy.get('gn-ui-metadata-quality-panel').should('be.visible')
    cy.get('gn-ui-multilingual-panel').should('not.exist')
    cy.get('md-editor-top-toolbar').find('gn-ui-button').eq(2).click()
    cy.get('gn-ui-metadata-quality-panel').should('not.exist')
    cy.get('gn-ui-multilingual-panel').should('not.exist')

    cy.step('should display abstract property checked when present')
    cy.get('md-editor-top-toolbar').find('gn-ui-button').eq(2).click()
    cy.get('gn-ui-metadata-quality-panel').should('be.visible')
    cy.get('gn-ui-metadata-quality-panel')
      .find('[data-cy="md-quality-btn-editor.record.form.field.abstract"]')
      .as('abstractButton')
    cy.get('@abstractButton').find('span').should('contain.text', 'Abstract')
    cy.get('@abstractButton')
      .find('ng-icon')
      .should('have.attr', 'name', 'iconoirBadgeCheck')

    cy.step('should display quality widget correctly (100%)')
    cy.get('gn-ui-metadata-quality gn-ui-progress-bar')
      .eq(0)
      .find('[data-cy=progressPercentage]')
      .invoke('text')
      .invoke('trim')
      .should('eql', '100%')

    cy.step('should display abstract property as missing when empty')
    cy.get('@abstractField').clear()
    cy.get('@abstractButton')
      .find('ng-icon')
      .should('have.attr', 'name', 'iconoirSystemShut')

    cy.step('should update quality widget (88%)')
    cy.get('gn-ui-metadata-quality gn-ui-progress-bar')
      .eq(0)
      .find('[data-cy=progressPercentage]')
      .invoke('text')
      .invoke('trim')
      .should('eql', '88%')

    cy.step('should update quality widget (100%)')
    cy.get('@abstractField').type('modified abstract')
    cy.get('gn-ui-metadata-quality gn-ui-progress-bar')
      .eq(0)
      .find('[data-cy=progressPercentage]')
      .invoke('text')
      .invoke('trim')
      .should('eql', '100%')
  })

  describe('metadata quality panel', () => {
    beforeEach(() => {
      cy.get('md-editor-top-toolbar').find('gn-ui-button').eq(2).click()
      cy.get('gn-ui-metadata-quality-panel').should('be.visible')
    })

    it('should navigate to the field of a missing criterion', () => {
      cy.step(
        'should highlight and focus the field when clicking an invalid criterion on the current page'
      )
      cy.get('@abstractField').clear()
      cy.get('gn-ui-metadata-quality-panel')
        .find('[data-cy="md-quality-btn-editor.record.form.field.abstract"]')
        .click()
      cy.get('gn-ui-form-field[data-cy=abstract]').should(
        'have.class',
        'gn-ui-field-focus-glow'
      )
      cy.focused().closest('gn-ui-form-field[data-cy=abstract]').should('exist')

      cy.step(
        'should scroll the field back into view when it is off-screen on the current page'
      )
      cy.get('gn-ui-record-form').closest('.overflow-auto').scrollTo('bottom')
      cy.get('gn-ui-metadata-quality-panel')
        .find('[data-cy="md-quality-btn-editor.record.form.field.abstract"]')
        .click()
      cy.get('gn-ui-form-field[data-cy=abstract]').should(($el) => {
        expect($el[0].getBoundingClientRect().top).to.be.within(
          0,
          Cypress.config('viewportHeight')
        )
      })

      cy.step(
        'should switch page, scroll to and highlight/focus the field when clicking an invalid criterion'
      )
      cy.get('@accessContactPageBtn').click()
      cy.get('gn-ui-form-field[data-cy=abstract]').should('not.exist')
      cy.get('gn-ui-metadata-quality-panel')
        .find('[data-cy="md-quality-btn-editor.record.form.field.abstract"]')
        .click()
      cy.get('gn-ui-form-field[data-cy=abstract]').should('be.visible')
      cy.get('gn-ui-form-field[data-cy=abstract]').should(($el) => {
        const { top, bottom } = $el[0].getBoundingClientRect()
        expect(top).to.be.within(0, Cypress.config('viewportHeight'))
        expect(bottom).to.be.greaterThan(0)
      })
      cy.get('gn-ui-form-field[data-cy=abstract]').should(
        'have.class',
        'gn-ui-field-focus-glow'
      )
      cy.focused().closest('gn-ui-form-field[data-cy=abstract]').should('exist')

      cy.step(
        'should not navigate nor highlight when clicking a valid criterion'
      )
      cy.get('@accessContactPageBtn').click()
      cy.get('gn-ui-metadata-quality-panel')
        .find('[data-cy="md-quality-btn-editor.record.form.field.title"]')
        .click()
      cy.get('gn-ui-form-field[data-cy=abstract]').should('not.exist')
      cy.get('gn-ui-record-form')
        .find('gn-ui-form-field.gn-ui-field-focus-glow')
        .should('not.exist')

      cy.step(
        'should highlight the whole section when the target field is hidden'
      )
      // (toggling a shortcut on then off leaves the emptied field hidden)
      cy.get('[data-cy=constraints-shortcut-toggles]')
        .find('gn-ui-check-toggle label')
        .eq(0)
        .click()
      cy.get('[data-cy=constraints-shortcut-toggles]')
        .find('gn-ui-check-toggle label')
        .eq(0)
        .click()
      cy.get('[data-cy=legalConstraints]').should('not.exist')
      cy.get('gn-ui-metadata-quality-panel')
        .find(
          '[data-cy="md-quality-btn-editor.record.form.field.legalConstraints"]'
        )
        .click()
      cy.get('gn-ui-record-form .gn-ui-field-focus-glow')
        .find('[data-cy=constraints-shortcut-toggles]')
        .should('exist')
    })
  })

  it('should edit the title, the reference dataset flag and the abstract', () => {
    const longTitle =
      'Metadata for E2E testing purpose. (this title is very long and should take several lines, so we can test the behavior of the title field when it is very long. just keep going until it hits 4 lines, now it should be long enough)'
    cy.get('gn-ui-form-field').first().find('textarea').as('titleField')
    cy.get('@titleField')
      .invoke('val')
      .should(
        'include',
        "Copy of record Stations d'épuration selon la directive Eaux Résiduelles Urbaines (91/271/CEE) en Wallonie"
      )
    cy.get('@abstractField')
      .invoke('val')
      .should('contain', 'Cette couche de points reprend les informations')

    cy.step('should show very long titles entirely')
    cy.get('@titleField').clear()
    cy.get('@titleField').type(longTitle)
    cy.get('gn-ui-form-field').first().invoke('height').should('eq', 144)

    // the toggle is shown because we are admin and this is a dataset record
    cy.step('should save the reference dataset flag immediately')
    cy.get('[data-cy=record-flag-toggle-IS_REFERENCE_DATASET]').as('flag')
    cy.get('@flag').find('input[type=checkbox]').should('not.be.checked')
    cy.intercept({ method: 'PUT', pathname: '**/records/*/tags' }).as(
      'tagRecord'
    )
    cy.get('@flag').find('label').click()
    cy.wait('@tagRecord')

    cy.step('should save the title and the abstract')
    cy.get('@titleField').clear()
    cy.get('@titleField').type('Test record modified')
    cy.editor_wrapPreviousDraft(recordUuid)
    cy.get('@abstractField').clear()
    cy.get('@abstractField').type('modified abstract')
    publishAndReload()
    cy.get('@titleField').should('have.value', 'Test record modified')
    cy.get('@abstractField').should('have.value', 'modified abstract')
    cy.get('@flag').find('input[type=checkbox]').should('be.checked')
  })

  it('should edit the image overview', () => {
    cy.get('gn-ui-image-input').as('imageInput')
    cy.get('@imageInput').should('be.visible')

    cy.step('should delete the image')
    cy.get('@imageInput').find('img').should('have.length', 1)
    cy.editor_wrapPreviousDraft(recordUuid)
    cy.get('[data-cy="delete-image"]').click()
    publishAndReload()
    cy.get('@imageInput').find('img').should('not.exist')

    cy.step('should add an image from a file, with an alternative text')
    cy.get('gn-ui-form-field-overviews label').selectFile(
      'src/fixtures/sample.png'
    )
    cy.get('@imageInput').find('img').should('have.length', 1)
    cy.get('@imageInput').contains('button', 'Alternate text').click()
    cy.editor_wrapPreviousDraft(recordUuid)
    cy.get('@imageInput')
      .find('gn-ui-text-input input')
      .type(
        '{selectall}{backspace}This is an alternative text for the test image'
      )
    publishAndReload()
    cy.get('@imageInput')
      .find('img')
      .should('have.length', 1)
      .its('0.naturalWidth') // the image is loaded
      .should('be.gt', 0)
    cy.get('@imageInput').contains('button', 'Alternate text').click()
    cy.get('@imageInput')
      .find('gn-ui-text-input input')
      .should('have.value', 'This is an alternative text for the test image')

    // nothing is published from here
    cy.step('should switch between the url input and the file upload')
    cy.get('[data-cy="delete-image"]').click()
    cy.get('[data-cy="imgUrlBtn"]').find('button').click()
    cy.get('[data-cy="imgUrlInput"] input').type('http://example.com/image.jpg')
    cy.get('gn-ui-form-field-overviews label').selectFile(
      'src/fixtures/sample.png'
    )
    cy.get('[data-cy="imgUrlInput"]').should('not.exist')
    cy.get('[data-cy="delete-image"]').click()
    cy.get('[data-cy="imgUrlInput"]').should('be.visible')

    cy.step('should upload a file by drag and drop')
    cy.get('[data-cy="imgUrlInput"] input').type('http://example.com/image.jpg')
    cy.get('gn-ui-form-field-overviews label').selectFile(
      'src/fixtures/sample.png',
      { action: 'drag-drop' }
    )
    cy.get('[data-cy="imgUrlInput"]').should('not.exist')
    cy.get('[data-cy="delete-image"]').click()

    cy.step('should show an error when the file is not an image')
    cy.get('gn-ui-form-field-overviews input[type="file"]').selectFile(
      {
        contents: Cypress.Buffer.from('test file content'),
        fileName: 'test.txt',
        mimeType: 'text/plain',
      },
      { action: 'drag-drop', force: true }
    )
    cy.get('[data-cy="imgErrorIcon"]').should('exist')
    cy.get('[data-cy="imgInputMsgPrimary"]').should(
      'contain',
      'The image could not be uploaded'
    )

    cy.step('should show an error when the image url is not valid')
    cy.intercept('HEAD', 'https://overview.img/42x42.png', {
      statusCode: 404,
    }).as('invalidImage')
    cy.get('[data-cy="imgUrlBtn"]').find('button').click()
    cy.get('[data-cy="imgUrlInput"] input').type(
      'https://overview.img/42x42.png'
    )
    cy.get('[data-cy="imgUrlInput"]').find('button').click()
    cy.wait('@invalidImage')
    cy.get('[data-cy="imgErrorIcon"]').should('exist')
    cy.get('[data-cy="imgInputMsgPrimary"]').should(
      'contain',
      'The image could not be uploaded'
    )
  })

  it('should edit the identifier, the dates and the update frequency', () => {
    cy.get('gn-ui-form-field-simple')
      .first()
      .find('input')
      .as('identifierField')
    cy.get('gn-ui-form-field-date').eq(0).find('input').as('createdField')
    cy.get('gn-ui-form-field-date').eq(1).find('input').as('updatedField')
    cy.get('gn-ui-form-field-update-frequency')
      .find('gn-ui-dropdown-selector')
      .as('frequencyDropdown')

    cy.step('should show the current values')
    cy.get('@identifierField').should(
      'have.value',
      'UWWTD_WASTE_WATER_TREATMENT'
    )
    cy.get('@createdField').should('have.value', '01/01/2005')
    cy.get('@updatedField').should('have.value', '11/01/2019')

    cy.step('should save the new values')
    cy.get('@identifierField').clear()
    cy.get('@identifierField').type('Test - resource identifier')
    cy.get('@createdField').type('{selectall}{del}01/02/2018{enter}')
    cy.get('@updatedField').type('{selectall}{del}01/03/2019{enter}')
    cy.editor_wrapPreviousDraft(recordUuid)
    cy.get('@frequencyDropdown').openDropdown().children('button').eq(3).click()
    publishAndReload()
    cy.get('@identifierField').should(
      'have.value',
      'Test - resource identifier'
    )
    cy.get('@createdField').should('have.value', '01/02/2018')
    cy.get('@updatedField').should('have.value', '01/03/2019')
    cy.get('@frequencyDropdown').should('contain', 'Data is updated each day')

    cy.step('should use the default frequency when updates are not regular')
    cy.editor_wrapPreviousDraft(recordUuid)
    cy.get('gn-ui-form-field-update-frequency')
      .find('gn-ui-check-toggle label')
      .click()
    publishAndReload()
    cy.get('@frequencyDropdown').should(
      'contain',
      'Data is repeatedly and frequently updated'
    )
  })

  it('should edit the parent record and the temporal extents', () => {
    cy.get('gn-ui-form-field-associated-records').as('associatedRecords')
    cy.get('gn-ui-form-field-temporal-extents').as('temporalExtents')

    cy.step('should add a parent record, a date and a period')
    cy.get('@associatedRecords').find('gn-ui-check-toggle label').click()
    cy.get('@associatedRecords')
      .find('gn-ui-text-input input')
      .type('a2f7f166-9643-4101-8227-5c4acddb0c21')
    cy.get('@associatedRecords')
      .find('gn-ui-dropdown-selector')
      .selectDropdownOption('largerWorkCitation')
    cy.get('@temporalExtents').find('gn-ui-button').should('have.length', 2)
    cy.get('@temporalExtents').find('gn-ui-button').eq(0).click()
    cy.get('@temporalExtents').find('gn-ui-date-picker').should('be.visible')
    cy.editor_wrapPreviousDraft(recordUuid)
    cy.get('@temporalExtents').find('gn-ui-button').eq(1).click()
    publishAndReload()
    cy.get('@associatedRecords')
      .find('gn-ui-text-input input')
      .should('have.value', 'a2f7f166-9643-4101-8227-5c4acddb0c21')
    cy.get('@associatedRecords')
      .find('gn-ui-dropdown-selector')
      .should('contain', 'Larger work citation')
    cy.get('@temporalExtents').find('gn-ui-date-picker').should('be.visible')
    cy.get('@temporalExtents')
      .find('gn-ui-date-range-picker')
      .should('be.visible')

    cy.step('should remove the parent record and the temporal extents')
    cy.get('@associatedRecords').find('gn-ui-check-toggle label').click()
    cy.get('@temporalExtents').find('[data-test="remove-item"]').eq(0).click()
    cy.get('@temporalExtents')
      .find('[data-test="remove-item"]')
      .should('have.length', 1)
    cy.editor_wrapPreviousDraft(recordUuid)
    cy.get('@temporalExtents').find('[data-test="remove-item"]').click()
    publishAndReload()
    cy.get('@associatedRecords').find('gn-ui-text-input').should('not.exist')
    cy.get('@temporalExtents')
      .find('[data-test="remove-item"]')
      .should('not.exist')

    cy.step('should keep the date picker open after selecting a start date')
    cy.get('@temporalExtents').find('gn-ui-button').eq(1).click()
    cy.get('@temporalExtents').find('[data-cy=date-picker-button]').click()
    cy.get('mat-calendar').contains('1').click()
    cy.get('mat-calendar').should('be.visible')
  })

  it('should edit the keywords and topics', () => {
    cy.get('gn-ui-form-field-keywords').find('gn-ui-badge').as('keywords')
    cy.get('gn-ui-form-field-topics').find('gn-ui-badge').as('topics')
    cy.get('@keywords').should('have.length', 41)
    cy.get('@topics').should('have.length', 1)

    cy.step('should add a keyword and a topic')
    cy.get('gn-ui-form-field-keywords').find('gn-ui-autocomplete').type('a')
    cy.get('mat-option').first().click()
    // the autocomplete is closed and cleared
    cy.get('mat-option').should('not.exist')
    cy.get('gn-ui-form-field-keywords')
      .find('gn-ui-autocomplete input')
      .should('have.value', '')
    cy.get('gn-ui-form-field-topics').find('gn-ui-dropdown-multiselect').click()
    cy.editor_wrapPreviousDraft(recordUuid)
    cy.get('[id^=dropdown-multiselect-] label').contains('Economy').click()
    cy.clickOnBody()
    publishAndReload()
    cy.get('@keywords').should('have.length', 42)
    cy.get('@keywords').last().should('have.text', 'Addresses')
    cy.get('@topics').should('have.length', 2)
    cy.get('@topics').last().should('have.text', 'Economy ')

    cy.step('should delete a keyword and a topic')
    cy.get('@keywords').last().find('gn-ui-button').click()
    cy.editor_wrapPreviousDraft(recordUuid)
    cy.get('@topics').last().find('gn-ui-button').click()
    publishAndReload()
    cy.get('@keywords').should('have.length', 41)
    cy.get('@topics').should('have.length', 1)
  })

  it('should edit the spatial extent', () => {
    cy.get('gn-ui-form-field-spatial-extent').as('spatialExtent')
    cy.get('@spatialExtent').find('gn-ui-map-container').should('be.visible')
    cy.get('@spatialExtent').find('gn-ui-badge').should('have.length', 1)
    cy.editor_wrapPreviousDraft(recordUuid)
    cy.get('@spatialExtent').find('gn-ui-autocomplete').type('France')
    cy.get('mat-option').first().click()
    cy.get('@spatialExtent').find('gn-ui-badge').should('have.length', 2)
    publishAndReload()
    cy.get('@spatialExtent').find('gn-ui-badge').should('have.length', 2)
  })

  it('should preview the text formatted in Markdown', () => {
    cy.get('gn-ui-form-field[data-cy=abstract]').as('abstract')
    cy.get('@abstractField').clear()
    cy.get('@abstractField').type(
      'This is **important**{enter}{enter}- first{enter}- second'
    )
    cy.get('@abstract').contains('button', 'Preview').click()
    cy.get('@abstractField').should('not.be.visible')
    cy.get('@abstract')
      .find('gn-ui-markdown-parser strong')
      .should('have.text', 'important')
    cy.get('@abstract')
      .find('gn-ui-markdown-parser li')
      .should('have.length', 2)
    cy.get('@abstract').contains('button', 'Edit').click()
    cy.get('@abstractField').should('be.visible')
  })

  it('should edit the license and the constraints', () => {
    cy.get('@accessContactPageBtn').click()

    cy.step('should select a new license and show it on reload')
    cy.get('gn-ui-form-field-license')
      .find('button')
      .children('div')
      .first()
      .invoke('text')
      .should('eq', ' Unknown or absent ')
    cy.editor_wrapPreviousDraft(recordUuid)
    cy.get('gn-ui-form-field-license')
      .find('gn-ui-dropdown-selector')
      .openDropdown()
      .children('button')
      .eq(2)
      .click()
    publishAndReload()
    cy.get('@accessContactPageBtn').click()
    cy.get('gn-ui-form-field-license')
      .find('button')
      .children('div')
      .first()
      .invoke('text')
      .should('eq', ' Creative Commons CC-0 ')

    cy.step('should add a few constraints and show it on reload')
    cy.editor_wrapPreviousDraft(recordUuid)
    cy.get('[data-cy=legalConstraints]')
      .find('gn-ui-button[data-cy=add-constraint-btn] button')
      .click()
    cy.get('[data-cy=legalConstraints]')
      .find('textarea')
      .last()
      .type('new legal constraint')

    // add from shortcuts
    cy.get('[data-cy=constraints-shortcut-btns]')
      .find('gn-ui-button')
      .eq(1)
      .click()
    cy.get('[data-cy=securityConstraints]')
      .find('textarea')
      .last()
      .type('new security constraint')

    // add from shortcuts
    cy.get('[data-cy=constraints-shortcut-btns]')
      .find('gn-ui-button')
      .eq(2)
      .click()
    cy.get('[data-cy=otherConstraints]')
      .find('textarea')
      .last()
      .type('new other constraint')
    cy.get('[data-cy=otherConstraints]')
      .find('gn-ui-button[data-cy=add-url-btn] button')
      .click()
    cy.get('[data-cy=otherConstraints]')
      .find('gn-ui-url-input')
      .last()
      .find('input')
      .type('http://www.example.com/abcd/1234')

    publishAndReload()
    cy.get('@accessContactPageBtn').click()

    cy.get('[data-cy=legalConstraints]')
      .find('gn-ui-constraint-card')
      .should('have.length', 5)
    cy.get('[data-cy=legalConstraints]')
      .find('textarea')
      .last()
      .invoke('val')
      .should('eq', 'new legal constraint')

    cy.get('[data-cy=securityConstraints]')
      .find('gn-ui-constraint-card')
      .should('have.length', 1)
    cy.get('[data-cy=securityConstraints]')
      .find('textarea')
      .last()
      .invoke('val')
      .should('eq', 'new security constraint')

    cy.get('[data-cy=otherConstraints]')
      .find('gn-ui-constraint-card')
      .should('have.length', 1)
    cy.get('[data-cy=otherConstraints]')
      .find('textarea')
      .last()
      .invoke('val')
      .should('eq', 'new other constraint')
    cy.get('[data-cy=otherConstraints]')
      .find('gn-ui-url-input input')
      .invoke('val')
      .should('include', 'http://www.example.com/abcd/1234')

    cy.step('should enable "no applicable constraints" and stay enabled')
    cy.editor_wrapPreviousDraft(recordUuid)
    cy.get('[data-cy=constraints-shortcut-toggles]')
      .find('gn-ui-check-toggle label')
      .eq(0)
      .click()

    publishAndReload()
    cy.get('@accessContactPageBtn').click()

    cy.get('[data-cy=constraints-shortcut-toggles]')
      .find('gn-ui-check-toggle input[type=checkbox]')
      .eq(0)
      .should('be.checked')

    // constraints are hidden
    cy.get('[data-cy=legalConstraints]').should('not.exist')
    cy.get('[data-cy=securityConstraints]').should('not.exist')
    cy.get('[data-cy=otherConstraints]').should('not.exist')

    // uncheck toggle
    cy.get('[data-cy=constraints-shortcut-toggles]')
      .find('gn-ui-check-toggle label')
      .eq(0)
      .click()

    // remaining constraints are shown
    cy.get('[data-cy=legalConstraints]').should('not.exist')
    cy.get('[data-cy=securityConstraints]')
      .find('gn-ui-constraint-card')
      .should('have.length', 1)
    cy.get('[data-cy=otherConstraints]')
      .find('gn-ui-constraint-card')
      .should('have.length', 1)
  })

  it('should edit the contacts of the resource', () => {
    cy.get('@accessContactPageBtn').click()

    // show the contacts for resource of the dataset
    cy.get('[data-test=displayedRoles]').children().should('have.length', 3)

    // delete a contact for resource
    cy.get('[data-test=displayedRoles]')
      .children()
      .find('gn-ui-contact-card')
      .should('have.length', 3)
    cy.editor_wrapPreviousDraft(recordUuid)

    // delete 2 out of 3 contacts
    cy.get('[data-test=displayedRoles] [data-test=remove-item]').first().click()
    cy.get('[data-test=displayedRoles] [data-test=remove-item]').first().click()

    publishAndReload()
    cy.get('@accessContactPageBtn').click()
    cy.get('[data-test=displayedRoles]')
      .children()
      .find('gn-ui-contact-card')
      .should('have.length', 1)

    // show the roles available to add
    cy.get('[data-test=rolesToPick]').children().should('have.length', 18)

    // click on a role adds it to the list of displayed role
    cy.get('[data-test="rolesToPick"]').children().eq(2).click()
    cy.get('[data-test=rolesToPick]').children().should('have.length', 17)
    cy.get('[data-test=displayedRoles]').children().should('have.length', 2)

    // add a contact for resource
    cy.get('[data-test=displayedRoles]')
      .children()
      .find('gn-ui-contact-card')
      .should('have.length', 1)
    cy.editor_wrapPreviousDraft(recordUuid)

    cy.get('[data-test=displayedRoles]')
      .find('gn-ui-autocomplete')
      .first()
      .type('bar')

    cy.get('mat-option')
      .should('have.text', ' Barbara Roberts (Barbie Inc.) ')
      .click()
    publishAndReload()
    cy.get('@accessContactPageBtn').click()
    cy.get('[data-test=displayedRoles]')
      .children()
      .find('gn-ui-contact-card')
      .should('have.length', 2)
  })

  it('should add, modify and delete an attachment', () => {
    cy.get('@resourcePageBtn').click()

    // adds a resource
    // item count before adding
    cy.get(
      'gn-ui-form-field-online-link-resources gn-ui-online-resource-card'
    ).should('have.length', 1)
    cy.editor_wrapPreviousDraft(recordUuid)
    // upload readme file
    cy.get('gn-ui-form-field-online-link-resources label').selectFile(
      'src/fixtures/readme.txt'
    )
    publishAndReload()
    cy.get('@resourcePageBtn').click()
    cy.get(
      'gn-ui-form-field-online-link-resources gn-ui-online-resource-card'
    ).should('have.length', 2)

    // modifies a resource
    cy.get('gn-ui-form-field-online-link-resources gn-ui-online-resource-card')
      .eq(1)
      .as('readmeLink')
    cy.get('@readmeLink')
      .find('[data-test=card-title]')
      .invoke('text')
      .invoke('trim')
      .should('eql', 'readme.txt')
    cy.editor_wrapPreviousDraft(recordUuid)
    // open modify dialog
    cy.get('@readmeLink').find('button[data-test=card-modify]').click()
    cy.get('gn-ui-modal-dialog gn-ui-text-input')
      .find('input')
      .type('{selectall}{del}new title!')
    cy.get('gn-ui-modal-dialog gn-ui-text-area')
      .find('textarea')
      .type('new description')
    cy.get('gn-ui-modal-dialog [data-cy=confirm-button]').click()
    publishAndReload()
    cy.get('@resourcePageBtn').click()
    cy.get('@readmeLink')
      .find('[data-test=card-title]')
      .invoke('text')
      .invoke('trim')
      .should('eql', 'new description')
    cy.get('@readmeLink').scrollIntoView()

    // deletes a resource
    // item count before deleting
    cy.get(
      'gn-ui-form-field-online-link-resources gn-ui-online-resource-card'
    ).should('have.length', 2)
    cy.editor_wrapPreviousDraft(recordUuid)
    // delete the second item
    cy.get(
      'gn-ui-form-field-online-link-resources gn-ui-sortable-list [data-test=remove-item]'
    )
      .eq(1)
      .click()
    publishAndReload()
    cy.get('@resourcePageBtn').click()
    cy.get(
      'gn-ui-form-field-online-link-resources gn-ui-online-resource-card'
    ).should('have.length', 1)
  })

  it('should add, modify and delete a distribution', () => {
    cy.get('@resourcePageBtn').click()

    // no feature catalog for an ISO19139 record
    cy.get('gn-ui-form-field-feature-catalog').should('not.exist')

    // adds a resource
    // item count before adding
    cy.get(
      'gn-ui-form-field-online-resources gn-ui-online-resource-card'
    ).should('have.length', 0)
    cy.editor_wrapPreviousDraft(recordUuid)
    // add a service distribution
    cy.get('[data-cy="online-resources-type"] button').eq(1).click()
    cy.get('gn-ui-online-service-resource-input mat-radio-button')
      .contains('WPS')
      .click()
    cy.get('gn-ui-form-field-online-resources')
      .find('gn-ui-url-input')
      .find('input')
      .first()
      .type('http://example.com/wps')
    cy.get('gn-ui-online-service-resource-input')
      .find('[data-cy="identifier-in-service"]')
      .type('A process name as identifier in service')
    cy.get('gn-ui-form-field-online-resources').find('button').eq(2).click()
    publishAndReload()
    cy.get('@resourcePageBtn').click()
    cy.get(
      'gn-ui-form-field-online-resources gn-ui-online-resource-card'
    ).should('have.length', 1)

    // modifies a resource
    cy.get('gn-ui-form-field-online-resources gn-ui-online-resource-card')
      .eq(0)
      .as('resourceService')
    cy.get('@resourceService')
      .find('[data-test=card-title]')
      .invoke('text')
      .invoke('trim')
      .should('eql', 'A process name as identifier in service')
    cy.editor_wrapPreviousDraft(recordUuid)
    // open modify dialog
    cy.get('@resourceService').find('button[data-test=card-modify]').click()
    cy.get('gn-ui-modal-dialog gn-ui-text-area')
      .find('textarea')
      .type('new description')
    cy.get('gn-ui-modal-dialog [data-cy=confirm-button]').click()
    publishAndReload()
    cy.get('@resourcePageBtn').click()
    cy.get('@resourceService')
      .find('[data-test=card-title]')
      .invoke('text')
      .invoke('trim')
      .should('eql', 'new description')
    cy.get('@resourceService').scrollIntoView()

    // deletes a resource
    // item count before deleting
    cy.get(
      'gn-ui-form-field-online-resources gn-ui-online-resource-card'
    ).should('have.length', 1)
    cy.editor_wrapPreviousDraft(recordUuid)
    // delete the first item
    cy.get(
      'gn-ui-form-field-online-resources gn-ui-sortable-list [data-test=remove-item]'
    )
      .eq(0)
      .click()
    publishAndReload()
    cy.get('@resourcePageBtn').click()
    cy.get(
      'gn-ui-form-field-online-resources gn-ui-online-resource-card'
    ).should('have.length', 0)
  })
})

describe('editor form: reference dataset toggle', () => {
  const shouldNotShowToggle = (title: string) => {
    cy.get('gn-ui-form-field')
      .first()
      .find('textarea')
      .invoke('val')
      .should('include', title)
    cy.get('[data-cy=record-flag-toggle-IS_REFERENCE_DATASET]').should(
      'not.exist'
    )
  }

  it('should hide the toggle from the users who are not admin', () => {
    cy.login('barbie', 'p4ssworD_')
    cy.visit('/edit/ee965118-2416-4d48-b07e-bbc696f002c2')
    shouldNotShowToggle(
      'SCoT (Schéma de cohérence territoriale) en région Hauts-de-France'
    )
  })

  it('should hide the toggle for a service', () => {
    cy.login('admin', 'admin', false)
    cy.visit('/edit/ce551730-ee1a-4de3-9b49-7e432375d08a')
    shouldNotShowToggle(
      'Copie (modifiable) de la fiche Sites de gestion des déchets miniers - Service de visualisation WMS'
    )
  })
})

describe('editor form: user who is not admin', () => {
  let recordUuid: string

  beforeEach(() => {
    cy.editor_createRecordCopy(undefined, 'barbie', 'p4ssworD_').then(
      (uuid) => (recordUuid = uuid)
    )
  })
  afterEach(() => cy.deleteRecord(recordUuid))

  it('should edit and publish their own record', () => {
    cy.visit(`/edit/${recordUuid}`)
    cy.get('gn-ui-form-field[data-cy=abstract] textarea').as('abstractField')
    cy.get('@abstractField').should('not.have.value', '')
    cy.editor_wrapPreviousDraft(recordUuid)
    cy.get('@abstractField').clear()
    cy.get('@abstractField').type('modified by Barbie')
    cy.editor_publishAndReload(recordUuid)
    cy.get('@abstractField').should('have.value', 'modified by Barbie')

    cy.step('should list it in their records')
    cy.visit('/my-space/my-records')
    cy.get('gn-ui-results-table').should('contain.text', 'Copy of record')
  })
})
