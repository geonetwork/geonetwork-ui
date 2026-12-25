const getInnerTexts = ($elts: JQuery<HTMLElement>): string[] =>
  $elts.toArray().map((elt) => elt.innerText.trim())

describe('organizations', () => {
  beforeEach(() => {
    cy.visit('/home/organisations')

    // aliases
    cy.get('gn-ui-organisations-filter')
      .find('gn-ui-dropdown-selector')
      .as('sort')
    cy.get('gn-ui-pagination').children('div').as('pagination')
    cy.get('gn-ui-organisations')
      .find('gn-ui-organisation-preview')
      .as('organizations')
    cy.get('@organizations')
      .find('[data-cy="organizationName"]')
      .as('organizationsName')
    cy.get('@organizations')
      .find('[data-cy="organizationDesc"]')
      .as('organizationsDesc')
    cy.get('@organizations')
      .find('[data-cy="organizationRecordsCount"]')
      .as('organizationsRecordsCount')
    cy.get('gn-ui-organisations-filter')
      .find('gn-ui-search-input')
      .as('organisationsSearch')
    cy.get('gn-ui-organisations')
      .find('gn-ui-organisations-result')
      .as('organisationsResult')
  })

  it('should list the organizations', () => {
    cy.step('should select the right tab')
    cy.get('datahub-navigation-menu')
      .find('button')
      .eq(2)
      .should('have.class', 'decoration-primary')

    cy.step('should list the sort options')
    cy.get('gn-ui-organisations-filter').should('be.visible')
    cy.get('@sort').openDropdown().children('button').should('have.length', 4)
    cy.clickOnBody()

    cy.step('should display a thumbnail, name, description and records count')
    cy.get('@organizations').find('gn-ui-thumbnail').should('be.visible')
    cy.get('@organizationsName').should(($names) => {
      expect(getInnerTexts($names)).to.not.include('')
    })
    // some organizations have no description
    cy.get('@organizationsDesc').should(($descriptions) => {
      expect(getInnerTexts($descriptions).join('')).to.not.equal('')
    })
    cy.get('@organizationsRecordsCount').should(($counts) => {
      getInnerTexts($counts).forEach((count) => expect(count).to.match(/^\d+$/))
    })

    cy.step('should display the information of the right organization')
    cy.get('@organizations')
      .filter(':contains("Bundesamt für Raumentwicklung")')
      .should('have.length', 1)
      .as('organization')
    cy.get('@organization')
      .find('[data-cy="organizationName"]')
      .should('contain', 'Bundesamt für Raumentwicklung')
    cy.get('@organization')
      .find('[data-cy="organizationDesc"]')
      .should('contain', 'Bundesamt für Raumentwicklung')
    cy.get('@organization')
      .find('[data-cy="organizationRecordsCount"]')
      .should('contain', '1')

    cy.step('should display an actual logo')
    cy.get('@organizations').find('img[src*="GN3.png"]').should('exist')

    cy.step('should open the organization page')
    cy.get('@organizationsName')
      .eq(11)
      .then(($clickedName) => {
        cy.get('@organizations').eq(11).click()
        const expectedUrlPart = encodeURIComponent($clickedName.text().trim())
          .replace(/\(/g, '%28')
          .replace(/\)/g, '%29')
        cy.url().should('contain', `organization/${expectedUrlPart}`)
      })
  })

  it('should sort the organizations by name and by records count', () => {
    const getInnerNumbers = ($elts: JQuery<HTMLElement>): number[] =>
      getInnerTexts($elts).map(Number)

    cy.step('should sort by name (desc)')
    cy.get('@sort').selectDropdownOption('desc,name')
    cy.get('@organizationsName').should(($orgsName) => {
      const names = getInnerTexts($orgsName)
      expect(names).to.eql([...names].sort((a, b) => b.localeCompare(a)))
    })

    cy.step('should sort by name (asc)')
    cy.get('@sort').selectDropdownOption('asc,name')
    cy.get('@organizationsName').should(($orgsName) => {
      const names = getInnerTexts($orgsName)
      expect(names).to.eql([...names].sort((a, b) => a.localeCompare(b)))
    })

    cy.step('should sort by records count (asc)')
    cy.get('@sort').selectDropdownOption('asc,recordCount')
    cy.get('@organizationsRecordsCount').should(($orgsRecordsCount) => {
      const counts = getInnerNumbers($orgsRecordsCount)
      expect(counts).to.eql([...counts].sort((a, b) => a - b))
    })

    cy.step('should sort by records count (desc)')
    cy.get('@sort').selectDropdownOption('desc,recordCount')
    cy.get('@organizationsRecordsCount').should(($orgsRecordsCount) => {
      const counts = getInnerNumbers($orgsRecordsCount)
      expect(counts).to.eql([...counts].sort((a, b) => b - a))
    })
  })

  it('should navigate between the pages', () => {
    cy.get('@pagination').should('be.visible')
    cy.get('@organizationsName').then(($firstPage) => {
      const firstPageNames = getInnerTexts($firstPage)
      const shouldBeOnFirstPage = () =>
        cy.get('@organizationsName').should(($names) => {
          expect(getInnerTexts($names)).to.eql(firstPageNames)
        })
      const shouldBeOnSecondPage = () =>
        cy.get('@organizationsName').should(($names) => {
          expect($names).to.have.length(12)
          expect(getInnerTexts($names)).to.not.include(firstPageNames[0])
        })

      cy.step('should go to the next page with the arrow')
      cy.get('@pagination').find('[data-cy=next-page]').click()
      shouldBeOnSecondPage()

      cy.step('should go back to the first page with the arrow')
      cy.get('@pagination').find('[data-cy=prev-page]').click()
      shouldBeOnFirstPage()

      cy.step('should go to the next page with the button')
      cy.get('@pagination').children('div').first().find('gn-ui-button').click()
      shouldBeOnSecondPage()
    })
  })

  it('should search the organizations', () => {
    const search = (text: string) =>
      cy.get('@organisationsSearch').type(`{selectall}{del}${text}`)

    cy.step('should search from the second page, ignoring accents and case')
    cy.get('@pagination').children('div').first().find('gn-ui-button').click()
    search('geo2france')
    cy.get('@organizationsName')
      .should('have.length', 1)
      .and('contain', 'Géo2France')
    cy.get('@organisationsResult').should('contain', '1')

    cy.step('should search multiple words')
    search('dreal hdf')
    cy.get('@organizationsName')
      .should('have.length', 1)
      .and('contain', 'DREAL HdF')
    cy.get('@organisationsResult').should('contain', '1')

    cy.step('should display multiple results and refine the search')
    search('de Li')
    cy.get('@organizationsName').should('have.length', 3)
    cy.get('@organisationsResult').should('contain', '3')
    cy.get('@organisationsSearch').type('lle')
    cy.get('@organizationsName').should('have.length', 1)
    cy.get('@organisationsResult').should('contain', '1')

    cy.step('should display a message when there is no result')
    search('An organisation that does not exist')
    cy.get('@organisationsResult').should('contain', 'No organizations found')
  })
})
