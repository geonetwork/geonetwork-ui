/* eslint-disable cypress/no-unnecessary-waiting */

describe('editor form', () => {
  let recordUuid: any

  beforeEach(() => {
    cy.editor_createRecordCopy().then((uuid) => {
      recordUuid = uuid
    })
  })

  beforeEach(() => {
    cy.login('admin', 'admin', false)
    cy.visit(`/edit/${recordUuid}`)

    // aliases
    cy.get('gn-ui-form-field[ng-reflect-model=abstract] textarea').as(
      'abstractField'
    )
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

  it('form display', () => {
    // opens the first page by default
    cy.get('@accessContactPageBtn').click()
    cy.visit(`/edit/${recordUuid}`)

    cy.get('@abstractField').should('be.visible')

    // form shows correctly
    cy.get('gn-ui-record-form').should('be.visible')
    cy.get('gn-ui-record-form gn-ui-form-field').should('have.length.gt', 0)
    cy.get('@saveStatus').should('eq', 'record_up_to_date')
    cy.screenshot({ capture: 'fullPage' })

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

    // it should toggle the metadata quality panel
    cy.get('md-editor-top-toolbar').find('gn-ui-button').eq(2).click()
    cy.get('gn-ui-metadata-quality-panel').should('be.visible')
    cy.get('gn-ui-metadata-quality-panel')
      .find('.font-title')
      .should('contain.text', 'Completeness')
    cy.get('md-editor-top-toolbar').find('gn-ui-button').eq(2).click()
    cy.get('gn-ui-metadata-quality-panel').should('not.exist')

    // it should switch between the metadata quality and multilingual panel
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

    // it should display abstract property checked when present
    cy.get('md-editor-top-toolbar').find('gn-ui-button').eq(2).click()
    cy.get('gn-ui-metadata-quality-panel').should('be.visible')
    cy.get('gn-ui-metadata-quality-panel')
      .find('[data-cy="md-quality-btn-editor.record.form.field.abstract"]')
      .as('abstractButton')
    cy.get('@abstractButton').find('span').should('contain.text', 'Abstract')
    cy.get('@abstractButton')
      .find('ng-icon')
      .should('have.attr', 'name', 'iconoirBadgeCheck')

    // it should display quality widget correctly (100%)
    cy.get('gn-ui-metadata-quality gn-ui-progress-bar')
      .eq(0)
      .find('[data-cy=progressPercentage]')
      .invoke('text')
      .invoke('trim')
      .should('eql', '100%')

    // it should display abstract property as missing when empty
    cy.get('@abstractField').clear()
    cy.get('@abstractButton')
      .find('ng-icon')
      .should('have.attr', 'name', 'iconoirSystemShut')

    // it should update quality widget (88%)
    cy.get('gn-ui-metadata-quality gn-ui-progress-bar')
      .eq(0)
      .find('[data-cy=progressPercentage]')
      .invoke('text')
      .invoke('trim')
      .should('eql', '88%')

    // it should update quality widget (100%)
    cy.get('@abstractField').type('modified abstract')
    cy.get('gn-ui-metadata-quality gn-ui-progress-bar')
      .eq(0)
      .find('[data-cy=progressPercentage]')
      .invoke('text')
      .invoke('trim')
      .should('eql', '100%')
  })

  describe('metadata quality panel navigation', () => {
    beforeEach(() => {
      cy.get('md-editor-top-toolbar').find('gn-ui-button').eq(2).click()
      cy.get('gn-ui-metadata-quality-panel').should('be.visible')
    })

    it('quality panel navigation', () => {
      // it should highlight and focus the field when clicking an invalid criterion on the current page
      cy.get('@abstractField').clear()
      cy.get('gn-ui-metadata-quality-panel')
        .find('[data-cy="md-quality-btn-editor.record.form.field.abstract"]')
        .click()
      cy.get('gn-ui-form-field[ng-reflect-model=abstract]').should(
        'have.class',
        'gn-ui-field-focus-glow'
      )
      cy.focused()
        .closest('gn-ui-form-field[ng-reflect-model=abstract]')
        .should('exist')

      // it should scroll the field back into view when it is off-screen on the current page
      cy.get('gn-ui-record-form').closest('.overflow-auto').scrollTo('bottom')
      cy.get('gn-ui-metadata-quality-panel')
        .find('[data-cy="md-quality-btn-editor.record.form.field.abstract"]')
        .click()
      cy.get('gn-ui-form-field[ng-reflect-model=abstract]').should(($el) => {
        expect($el[0].getBoundingClientRect().top).to.be.within(
          0,
          Cypress.config('viewportHeight')
        )
      })

      // it should switch page, scroll to and highlight/focus the field when clicking an invalid criterion
      cy.get('@accessContactPageBtn').click()
      cy.get('gn-ui-form-field[ng-reflect-model=abstract]').should('not.exist')
      cy.get('gn-ui-metadata-quality-panel')
        .find('[data-cy="md-quality-btn-editor.record.form.field.abstract"]')
        .click()
      cy.get('gn-ui-form-field[ng-reflect-model=abstract]').should('be.visible')
      cy.get('gn-ui-form-field[ng-reflect-model=abstract]').should(($el) => {
        const { top, bottom } = $el[0].getBoundingClientRect()
        expect(top).to.be.within(0, Cypress.config('viewportHeight'))
        expect(bottom).to.be.greaterThan(0)
      })
      cy.get('gn-ui-form-field[ng-reflect-model=abstract]').should(
        'have.class',
        'gn-ui-field-focus-glow'
      )
      cy.focused()
        .closest('gn-ui-form-field[ng-reflect-model=abstract]')
        .should('exist')

      // it should not navigate nor highlight when clicking a valid criterion
      cy.get('@accessContactPageBtn').click()
      cy.get('gn-ui-metadata-quality-panel')
        .find('[data-cy="md-quality-btn-editor.record.form.field.title"]')
        .click()
      cy.get('gn-ui-form-field[ng-reflect-model=abstract]').should('not.exist')
      cy.get('gn-ui-record-form')
        .find('gn-ui-form-field.gn-ui-field-focus-glow')
        .should('not.exist')

      // it should highlight the whole section when the target field is hidden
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

  describe('form fields', () => {
    before(() => {
      // Contacts are picked from the GeoNetwork directory, which is empty in the test catalog.
      cy.login('admin', 'admin', false)
      cy.getCookie('XSRF-TOKEN')
        .its('value')
        .then((token) => {
          cy.request({
            url: '/geonetwork/srv/api/records?metadataType=SUB_TEMPLATE&uuidProcessing=OVERWRITE&publishToAll=true&group=2',
            method: 'PUT',
            headers: {
              accept: 'application/json',
              'Content-Type': 'application/xml',
              'X-XSRF-TOKEN': token,
            },
            body: `<gmd:CI_ResponsibleParty uuid="e2e-contact-barbara-roberts"
    xmlns:gmd="http://www.isotc211.org/2005/gmd"
    xmlns:gco="http://www.isotc211.org/2005/gco">
    <gmd:individualName><gco:CharacterString>Barbara Roberts</gco:CharacterString></gmd:individualName>
    <gmd:organisationName><gco:CharacterString>Barbie Inc.</gco:CharacterString></gmd:organisationName>
    <gmd:contactInfo><gmd:CI_Contact><gmd:address><gmd:CI_Address>
      <gmd:electronicMailAddress><gco:CharacterString>barbie@email.org</gco:CharacterString></gmd:electronicMailAddress>
    </gmd:CI_Address></gmd:address></gmd:CI_Contact></gmd:contactInfo>
    <gmd:role><gmd:CI_RoleCode codeList="http://standards.iso.org/iso/19139/resources/gmxCodelists.xml#CI_RoleCode" codeListValue="pointOfContact"/></gmd:role>
  </gmd:CI_ResponsibleParty>`,
          })
        })
    })

    it('about section', () => {
      // TITLE
      // it shows the title
      cy.get('gn-ui-form-field')
        .first()
        .find('textarea')
        .invoke('val')
        .should(
          'include',
          "Copy of record Stations d'épuration selon la directive Eaux Résiduelles Urbaines (91/271/CEE) en Wallonie"
        )

      // it shows very long titles entirely
      cy.editor_wrapPreviousDraft(recordUuid)
      cy.get('gn-ui-form-field').first().find('textarea').focus()
      cy.focused().clear()
      cy.get('gn-ui-form-field').first().find('textarea').focus()
      cy.focused().type(
        'Metadata for E2E testing purpose. (this title is very long and should take several lines, so we can test the behavior of the title field when it is very long. just keep going until it hits 4 lines, now it should be long enough)'
      )
      cy.get('gn-ui-form-field').first().invoke('height').should('eq', 144)

      // it edits and saves the title
      cy.editor_wrapPreviousDraft(recordUuid)
      cy.get('gn-ui-form-field').first().find('textarea').focus()
      cy.focused().clear()
      cy.get('gn-ui-form-field').first().find('textarea').focus()
      cy.focused().type('Test record modified')
      cy.clickOnBody() // make sure the blur event is called
      cy.editor_publishAndReload(recordUuid)
      cy.get('@saveStatus').should('eq', 'record_up_to_date')
      cy.get('gn-ui-form-field')
        .first()
        .find('textarea')
        .invoke('val')
        .should('eq', 'Test record modified')

      // IS REFERENCE DATASET
      // it shows the toggle (because we're admin and this is a dataset record)
      cy.get('[data-cy=record-flag-toggle-IS_REFERENCE_DATASET]').should(
        'exist'
      )
      cy.get('[data-cy=record-flag-toggle-IS_REFERENCE_DATASET]')
        .find('input[type=checkbox]')
        .should('not.be.checked')

      // it enables the flag and persists it across a reload
      // Note: this does not interact with the draft system yet
      cy.intercept({ method: 'PUT', pathname: '**/records/*/tags' }).as(
        'tagRecord'
      )
      cy.get('[data-cy=record-flag-toggle-IS_REFERENCE_DATASET]')
        .find('label')
        .click()
      cy.get('[data-cy=record-flag-toggle-IS_REFERENCE_DATASET]')
        .find('input[type=checkbox]')
        .should('be.checked')
      cy.wait('@tagRecord')
      cy.reload()
      cy.get('[data-cy=record-flag-toggle-IS_REFERENCE_DATASET]')
        .find('input[type=checkbox]')
        .should('be.checked')

      // ABSTRACT
      // it shows the abstract
      cy.get('@abstractField')
        .invoke('val')
        .should('contain', 'Cette couche de points reprend les informations')

      // it edits and saves the abstract
      cy.editor_wrapPreviousDraft(recordUuid)
      cy.get('@abstractField').clear()
      cy.get('@abstractField').type('modified abstract')
      cy.editor_publishAndReload(recordUuid)
      cy.get('@saveStatus').should('eq', 'record_up_to_date')
      cy.get('@abstractField').invoke('val').should('eq', 'modified abstract')

      cy.get('gn-ui-record-form')
        .children('div')
        .first()
        .children('div')
        .eq(3)
        .as('aboutSection')

      // graphic overview
      // it shows the graphic overview
      cy.get('gn-ui-image-input').should('be.visible')

      // it allows to delete images from the graphic overview
      cy.get('gn-ui-image-input').find('img').should('have.length', 1)
      cy.editor_wrapPreviousDraft(recordUuid)
      cy.get('gn-ui-image-input').find('gn-ui-button').eq(1).click()
      cy.editor_publishAndReload(recordUuid)
      cy.get('@saveStatus').should('eq', 'record_up_to_date')
      cy.get('gn-ui-image-input').find('img').should('have.length', 0)

      // it allows to add overviews by URL
      cy.get('gn-ui-image-input').find('gn-ui-button').find('button').click()
      cy.get('gn-ui-url-input').should('be.visible')

      // it adds overviews
      cy.editor_wrapPreviousDraft(recordUuid)
      cy.get('gn-ui-form-field-overviews label').selectFile(
        'src/fixtures/sample.png'
      )
      cy.editor_publishAndReload(recordUuid)
      cy.intercept({
        method: 'GET',
        url: '**/attachments/sample.png',
      }).as('importUrlRequest')
      cy.get('@importUrlRequest')
        .its('response.statusCode')
        .should('be.oneOf', [200, 304]) // the backend may respond with a "not changed" code
      cy.get('@saveStatus').should('eq', 'record_up_to_date')
      cy.get('gn-ui-image-input').find('img').should('have.length', 1)

      // it allows to add an alternative text
      cy.get('gn-ui-image-input').find('gn-ui-button').eq(2).click()
      cy.get('gn-ui-image-input').find('gn-ui-text-input').scrollIntoView()
      cy.get('gn-ui-image-input').find('gn-ui-text-input').should('be.visible')

      // it shows and modifies alternative text for an image
      cy.editor_wrapPreviousDraft(recordUuid)
      cy.get('gn-ui-text-input input').type(
        '{selectall}{backspace}This is an alternative text for the test image'
      )
      cy.editor_publishAndReload(recordUuid)
      cy.get('@saveStatus').should('eq', 'record_up_to_date')
      cy.get('gn-ui-image-input').find('gn-ui-button').eq(2).click()
      cy.get('gn-ui-text-input input')
        .invoke('val')
        .should('eq', 'This is an alternative text for the test image')

      // image field
      cy.get('[data-cy="delete-image"]').click()

      // it allows switching between URL input and file upload
      // First add by URL
      cy.get('gn-ui-image-input').find('gn-ui-button').find('button').click()
      cy.get('gn-ui-url-input').should('be.visible')
      cy.get('gn-ui-url-input input').type('http://example.com/image.jpg')

      // Then try to upload a file - URL input should disappear
      cy.get('gn-ui-form-field-overviews label').selectFile(
        'src/fixtures/sample.png'
      )
      cy.get('gn-ui-url-input').should('not.exist')

      // Try URL input again - should clear previous file
      cy.get('gn-ui-image-input').find('[data-cy="delete-image"]').click()
      cy.get('gn-ui-url-input').should('be.visible')

      // it handles drag and drop file upload
      // First add by URL
      cy.get('gn-ui-url-input input').type('http://example.com/image.jpg')

      // Then drag and drop a file
      cy.get('gn-ui-form-field-overviews label').selectFile(
        'src/fixtures/sample.png',
        { action: 'drag-drop' }
      )

      // URL input should be hidden
      cy.get('gn-ui-url-input').should('not.exist')

      cy.get('[data-cy="delete-image"]').click()

      // it shows icon and error messages when uploading non image file
      // Drag and drop non file image
      cy.get('input[type="file"]').selectFile(
        {
          contents: Cypress.Buffer.from('test file content'),
          fileName: 'test.txt',
          mimeType: 'text/plain',
        },
        { action: 'drag-drop', force: true }
      )

      // Error display should show
      cy.get('[data-cy="imgErrorIcon"]').should('exist')
      cy.get('[data-cy="imgInputMsgPrimary"]').should(
        'contain',
        'The image could not be uploaded'
      )

      // it shows icon and error messages when invalid image url
      // Emulate error with an invalid image url
      cy.get('[data-cy="imgUrlBtn"]').find('button').click()
      cy.get('[data-cy="imgUrlInput"]')
        .find('input')
        .type('https://overview.img/42x42.png')
      cy.get('[data-cy="imgUrlInput"]').find('button').click()

      // Error display should show
      cy.get('[data-cy="imgErrorIcon"]').should('exist')
      cy.get('[data-cy="imgInputMsgPrimary"]').should(
        'contain',
        'The image could not be uploaded'
      )

      // resource identifier
      // it shows the resource identifier
      cy.get('@aboutSection')
        .find('gn-ui-form-field-simple')
        .first()
        .find('input')
        .invoke('val')
        .should('eq', 'UWWTD_WASTE_WATER_TREATMENT')

      // it edits and saves the resource identifier
      cy.editor_wrapPreviousDraft(recordUuid)
      cy.get('gn-ui-form-field-simple').first().find('input').clear()
      cy.get('gn-ui-form-field-simple')
        .first()
        .find('input')
        .type('Test - resource identifier')
      cy.editor_publishAndReload(recordUuid)
      cy.get('@saveStatus').should('eq', 'record_up_to_date')
      cy.get('gn-ui-form-field-simple')
        .first()
        .find('input')
        .invoke('val')
        .should('eq', 'Test - resource identifier')

      // resource created
      cy.get('@aboutSection')
        .find('gn-ui-form-field-date')
        .eq(0)
        .as('resourceCreatedField')

      // it shows the resource creation date
      cy.get('@resourceCreatedField')
        .find('input')
        .invoke('val')
        .should('eq', '01/01/2005')

      // it edits and saves the resource creation date
      cy.editor_wrapPreviousDraft(recordUuid)
      cy.get('@resourceCreatedField')
        .find('input')
        .type('{selectall}{del}01/01/2019{enter}')
      cy.editor_publishAndReload(recordUuid)
      cy.get('@saveStatus').should('eq', 'record_up_to_date')
      cy.get('@resourceCreatedField')
        .find('input')
        .invoke('val')
        .should('eq', '01/01/2019')

      // resource updated
      cy.get('@aboutSection')
        .find('gn-ui-form-field-date')
        .eq(1)
        .as('resourceUpdatedField')

      // it shows the resource update date
      cy.get('@resourceUpdatedField')
        .find('input')
        .invoke('val')
        .should('eq', '11/01/2019')

      // it edits and saves the resource update date
      cy.editor_wrapPreviousDraft(recordUuid)
      cy.get('@resourceUpdatedField')
        .find('input')
        .type('{selectall}{del}01/01/2019{enter}')
      cy.editor_publishAndReload(recordUuid)
      cy.get('@saveStatus').should('eq', 'record_up_to_date')
      cy.get('@resourceUpdatedField')
        .find('input')
        .invoke('val')
        .should('eq', '01/01/2019')

      // update frequency
      // when the regularity switch is on
      // it should allow to select a frequency
      cy.editor_wrapPreviousDraft(recordUuid)
      cy.get('gn-ui-form-field-update-frequency')
        .find('gn-ui-dropdown-selector')
        .openDropdown()
        .children('button')
        .eq(3)
        .click()
      cy.editor_publishAndReload(recordUuid)
      cy.get('@saveStatus').should('eq', 'record_up_to_date')
      cy.get('gn-ui-form-field-update-frequency')
        .find('gn-ui-dropdown-selector')
        .getActiveDropdownOption()
        .find('span')
        .invoke('text')
        .should('eq', ' Data is updated each day ')

      cy.clickOnBody()

      // when the regularity switch is off
      // it should show default frequency
      cy.editor_wrapPreviousDraft(recordUuid)
      cy.get('gn-ui-form-field-update-frequency')
        .find('gn-ui-check-toggle label')
        .click()
      cy.editor_publishAndReload(recordUuid)
      cy.get('@saveStatus').should('eq', 'record_up_to_date')
      cy.get('gn-ui-form-field-update-frequency')
        .find('gn-ui-dropdown-selector')
        .find('button')
        .find('div')
        .invoke('text')
        .should('eq', ' Data is repeatedly and frequently updated ')

      // associated records
      // it should allow toggling on and filling in a parent link
      cy.editor_wrapPreviousDraft(recordUuid)
      cy.get('gn-ui-form-field-associated-records')
        .find('gn-ui-check-toggle label')
        .click()
      cy.get('gn-ui-form-field-associated-records')
        .find('gn-ui-text-input input')
        .type('a2f7f166-9643-4101-8227-5c4acddb0c21')
      cy.get('gn-ui-form-field-associated-records')
        .find('gn-ui-dropdown-selector')
        .selectDropdownOption('largerWorkCitation')
      cy.editor_publishAndReload(recordUuid)
      cy.get('@saveStatus').should('eq', 'record_up_to_date')
      cy.get('gn-ui-form-field-associated-records')
        .find('gn-ui-text-input input')
        .invoke('val')
        .should('eq', 'a2f7f166-9643-4101-8227-5c4acddb0c21')
      cy.get('gn-ui-form-field-associated-records')
        .find('gn-ui-dropdown-selector')
        .find('button')
        .find('div')
        .invoke('text')
        .should('eq', ' Larger work citation ')

      // it should remove the parent link when the toggle is switched off
      cy.editor_wrapPreviousDraft(recordUuid)
      cy.get('gn-ui-form-field-associated-records')
        .find('gn-ui-check-toggle label')
        .click()
      cy.editor_publishAndReload(recordUuid)
      cy.get('@saveStatus').should('eq', 'record_up_to_date')
      cy.get('gn-ui-form-field-associated-records')
        .find('gn-ui-text-input')
        .should('not.exist')

      // temporal extents
      // it should show the two extents buttons
      cy.get('gn-ui-form-field-temporal-extents')
        .find('gn-ui-button')
        .should('have.length', 2)

      // it adds a time instant
      cy.editor_wrapPreviousDraft(recordUuid)
      cy.get('gn-ui-form-field-temporal-extents')
        .find('gn-ui-button')
        .first()
        .click()
      cy.editor_publishAndReload(recordUuid)
      cy.get('@saveStatus').should('eq', 'record_up_to_date')
      cy.get('gn-ui-form-field-temporal-extents')
        .find('gn-ui-date-picker')
        .should('be.visible')

      // it adds a time period
      cy.editor_wrapPreviousDraft(recordUuid)
      cy.get('gn-ui-form-field-temporal-extents')
        .find('gn-ui-button')
        .eq(1)
        .click()
      cy.editor_publishAndReload(recordUuid)
      cy.get('@saveStatus').should('eq', 'record_up_to_date')
      cy.get('gn-ui-form-field-temporal-extents')
        .find('gn-ui-date-range-picker')
        .should('exist')

      // it should delete dates
      cy.editor_wrapPreviousDraft(recordUuid)
      cy.get('gn-ui-form-field-temporal-extents')
        .find('[data-test="remove-item"]')
        .first()
        .click()
      cy.get('gn-ui-form-field-temporal-extents')
        .find('[data-test="remove-item"]')
        .first()
        .click()
      cy.editor_publishAndReload(recordUuid)
      cy.get('@saveStatus').should('eq', 'record_up_to_date')
      cy.get('gn-ui-form-field-temporal-extents')
        .find('[data-test="remove-item"]')
        .should('have.length', 0)

      // date picker in sortable list
      // it should keep the date picker open when selecting the start date of a range
      cy.get('gn-ui-form-field-temporal-extents gn-ui-button').eq(1).click()
      cy.get('gn-ui-form-field-temporal-extents')
        .find('[data-cy=date-picker-button]')
        .click()
      cy.get('mat-calendar').contains('1').click()
      cy.get('mat-calendar').should('be.visible')
    })

    it('classification', () => {
      // keywords
      // should show the current keywords
      cy.get('gn-ui-form-field-keywords').find('gn-ui-badge').as('keywords')
      cy.get('@keywords').should('have.length', 41)

      // should add a keyword
      cy.editor_wrapPreviousDraft(recordUuid)
      cy.get('gn-ui-form-field-keywords').find('gn-ui-autocomplete').type('a')
      cy.get('mat-option').first().click()
      cy.editor_publishAndReload(recordUuid)
      cy.get('@saveStatus').should('eq', 'record_up_to_date')
      cy.get('@keywords').should('have.length', 42)
      cy.get('@keywords').last().should('have.text', 'Addresses')

      // should close the autocomplete and clear the input after selecting a keyword
      cy.get('gn-ui-form-field-keywords').find('gn-ui-autocomplete').type('a')
      cy.get('mat-option').first().click()
      cy.get('mat-option').should('not.exist')
      cy.get('gn-ui-form-field-keywords')
        .find('gn-ui-autocomplete')
        .find('input')
        .should('have.value', '')

      // should delete a keyword
      cy.editor_wrapPreviousDraft(recordUuid)
      cy.get('@keywords').last().find('gn-ui-button').click()
      cy.editor_publishAndReload(recordUuid)
      cy.get('@saveStatus').should('eq', 'record_up_to_date')
      cy.get('@keywords').should('have.length', 41)

      // Topics
      // should show the current topics
      cy.get('gn-ui-form-field-topics').find('gn-ui-badge').as('topics')
      cy.get('@topics').should('have.length', 1)

      // should add a topic
      cy.editor_wrapPreviousDraft(recordUuid)
      cy.get('gn-ui-form-field-topics')
        .find('gn-ui-dropdown-multiselect')
        .click()
      cy.get('[id^=dropdown-multiselect-] label').contains('Economy').click()
      cy.clickOnBody()
      cy.editor_publishAndReload(recordUuid)
      cy.get('@saveStatus').should('eq', 'record_up_to_date')
      cy.get('@topics')
        .should('have.length', 2)
        .last()
        .should('have.text', 'Economy ')

      // should delete a topic
      cy.editor_wrapPreviousDraft(recordUuid)
      cy.get('@topics').last().find('gn-ui-button').click()
      cy.editor_publishAndReload(recordUuid)
      cy.get('@saveStatus').should('eq', 'record_up_to_date')
      cy.get('@topics').should('have.length', 1)
    })

    it('licenses & constraints', () => {
      cy.get('@accessContactPageBtn').click()

      // should select a new license and show it on reload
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
      cy.editor_publishAndReload(recordUuid)
      cy.get('@accessContactPageBtn').click()
      cy.get('@saveStatus').should('eq', 'record_up_to_date')
      cy.get('gn-ui-form-field-license')
        .find('button')
        .children('div')
        .first()
        .invoke('text')
        .should('eq', ' Creative Commons CC-0 ')

      // should add a few constraints and show it on reload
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

      cy.screenshot({ capture: 'fullPage' })
      cy.editor_publishAndReload(recordUuid)
      cy.get('@accessContactPageBtn').click()
      cy.get('@saveStatus').should('eq', 'record_up_to_date')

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

      // should enable "no applicable constraints" and stay enabled
      cy.editor_wrapPreviousDraft(recordUuid)
      cy.get('[data-cy=constraints-shortcut-toggles]')
        .find('gn-ui-check-toggle label')
        .eq(0)
        .click()

      cy.editor_publishAndReload(recordUuid)
      cy.get('@accessContactPageBtn').click()
      cy.get('@saveStatus').should('eq', 'record_up_to_date')

      cy.get('[data-cy=constraints-shortcut-toggles]')
        .find('gn-ui-check-toggle input[type=checkbox]')
        .eq(0)
        .invoke('val')
        .should('eq', 'on')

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

    it('contacts for metadata & for resource', () => {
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
      cy.get('[data-test=displayedRoles] [data-test=remove-item]')
        .first()
        .click()
      cy.get('[data-test=displayedRoles] [data-test=remove-item]')
        .first()
        .click()

      cy.editor_publishAndReload(recordUuid)
      cy.get('@accessContactPageBtn').click()
      cy.get('@saveStatus').should('eq', 'record_up_to_date')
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

      cy.contains('mat-option', 'Barbie Inc. (Barbara Roberts)').click()
      cy.editor_publishAndReload(recordUuid)
      cy.get('@accessContactPageBtn').click()
      cy.get('@saveStatus').should('eq', 'record_up_to_date')
      cy.get('[data-test=displayedRoles]')
        .children()
        .find('gn-ui-contact-card')
        .should('have.length', 2)
      cy.get('[data-test=displayedRoles]')
        .should('contain', 'Barbara Roberts')
        .and('contain', 'barbie@email.org')
    })

    it('attachments', () => {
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
      cy.editor_publishAndReload(recordUuid)
      cy.get('@saveStatus').should('eq', 'record_up_to_date')
      cy.get('@resourcePageBtn').click()
      cy.get(
        'gn-ui-form-field-online-link-resources gn-ui-online-resource-card'
      ).should('have.length', 2)

      // modifies a resource
      cy.get(
        'gn-ui-form-field-online-link-resources gn-ui-online-resource-card'
      )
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
      cy.editor_publishAndReload(recordUuid)
      cy.get('@resourcePageBtn').click()
      cy.get('@readmeLink')
        .find('[data-test=card-title]')
        .invoke('text')
        .invoke('trim')
        .should('eql', 'new description')
      cy.get('@readmeLink').scrollIntoView()
      cy.screenshot({ capture: 'viewport' })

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
      cy.editor_publishAndReload(recordUuid)
      cy.get('@saveStatus').should('eq', 'record_up_to_date')
      cy.get('@resourcePageBtn').click()
      cy.get(
        'gn-ui-form-field-online-link-resources gn-ui-online-resource-card'
      ).should('have.length', 1)
    })

    it('distributions', () => {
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
      cy.editor_publishAndReload(recordUuid)
      cy.get('@saveStatus').should('eq', 'record_up_to_date')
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
      cy.editor_publishAndReload(recordUuid)
      cy.get('@resourcePageBtn').click()
      cy.get('@resourceService')
        .find('[data-test=card-title]')
        .invoke('text')
        .invoke('trim')
        .should('eql', 'new description')
      cy.get('@resourceService').scrollIntoView()
      cy.screenshot({ capture: 'viewport' })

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
      cy.editor_publishAndReload(recordUuid)
      cy.get('@saveStatus').should('eq', 'record_up_to_date')
      cy.get('@resourcePageBtn').click()
      cy.get(
        'gn-ui-form-field-online-resources gn-ui-online-resource-card'
      ).should('have.length', 0)
    })
  })
})

describe('non-admin profile, dataset record', () => {
  beforeEach(() => {
    cy.login('barbie', 'p4ssworD_')
    cy.visit(`/edit/ee965118-2416-4d48-b07e-bbc696f002c2`)
  })

  it('form fields', () => {
    // title check
    cy.get('gn-ui-form-field')
      .first()
      .find('textarea')
      .invoke('val')
      .should(
        'include',
        'SCoT (Schéma de cohérence territoriale) en région Hauts-de-France'
      )

    // it does not show the toggle
    cy.get('[data-cy=record-flag-toggle-IS_REFERENCE_DATASET]').should(
      'not.exist'
    )
  })
})

describe('service record', () => {
  beforeEach(() => {
    cy.login('admin', 'admin', false)
    cy.visit(`/edit/ce551730-ee1a-4de3-9b49-7e432375d08a`) // service record
  })

  it('form fields', () => {
    // title check
    cy.get('gn-ui-form-field')
      .first()
      .find('textarea')
      .invoke('val')
      .should(
        'include',
        'Copie (modifiable) de la fiche Sites de gestion des déchets miniers - Service de visualisation WMS'
      )

    // it does not show the reference dataset toggle
    cy.get('[data-cy=record-flag-toggle-IS_REFERENCE_DATASET]').should(
      'not.exist'
    )
  })
})
