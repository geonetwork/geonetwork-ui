describe('dashboard', () => {
  let newRecordUuid: string

  // delete the new record to not leak to other tests
  afterEach(() => {
    if (newRecordUuid) cy.deleteRecord(newRecordUuid)
    newRecordUuid = undefined
  })

  beforeEach(() => {
    cy.login('admin', 'admin', false)
    cy.clearRecordDrafts()
    cy.visit('/')
  })

  function checkCurrentPage(page: number) {
    cy.get(`gn-ui-pagination-buttons div[data-test="page-${page}"]`).should(
      'exist'
    )
  }

  it('should list, sort, select and paginate the catalog records', () => {
    cy.step('should redirect to search')
    cy.url().should('include', '/catalog/search')

    cy.step('should display default avatar (monsterid)')
    cy.get('gn-ui-avatar')
      .children('img')
      .should('have.attr', 'src')
      .should('eq', 'https://www.gravatar.com/avatar/?d=monsterid')

    cy.step('should display the correct amount of records')
    cy.get('gn-ui-results-table')
      .find('[data-cy="table-row"]')
      .should('have.length', '15')

    // MULTILINGUAL

    cy.step('should show a multilingual icon when the record is multilingual')
    cy.get('gn-ui-results-table')
      .find('[data-cy-title="Leitungskataster Fernwärme AEW Energie AG"]')
      .find('[data-cy="multilingual-indicator"]')
      .should('exist')

    cy.step(
      'should NOT show a multilingual icon when the record is NOT multilingual'
    )
    cy.get('gn-ui-results-table')
      .find(
        '[data-cy-title="Zones de collecte de déchets en porte à porte - par flux de collecte, jour et horaire de tournée"]'
      )
      .find('[data-cy="multilingual-indicator"]')
      .should('not.exist')

    // PAGINATION

    cy.step('should display different results on click on arrow')
    cy.get('gn-ui-results-table')
      .find('.table-row-cell')
      .eq(1)
      .invoke('text')
      .invoke('trim')
      .as('pageOneFirstRecord')

    // go to page 2 (url): first record is different!
    cy.visit('/catalog/search?_page=2')
    cy.get('gn-ui-results-table')
      .find('[data-cy="resultItemTitle"]')
      .should('exist')
    cy.url().should('include', '_page=2')
    checkCurrentPage(2)
    cy.then(function () {
      cy.get('gn-ui-results-table')
        .find('.table-row-cell')
        .eq(1)
        .invoke('text')
        .invoke('trim')
        .should('not.equal', this.pageOneFirstRecord)
    })
    cy.visit('/')

    // go to page 2 (click)
    cy.get('gn-ui-pagination-buttons').find('[data-test="page-2"]').click()
    cy.url().should('include', '_page=2')
    cy.then(function () {
      cy.get('gn-ui-results-table')
        .find('.table-row-cell')
        .eq(1)
        .invoke('text')
        .invoke('trim')
        .should('not.equal', this.pageOneFirstRecord)
    })

    // go back to page 1 (click)
    cy.get('gn-ui-pagination-buttons').find('[data-test="page-1"]').click()
    cy.url().should('include', '_page=1')
    cy.then(function () {
      cy.get('gn-ui-results-table')
        .find('.table-row-cell')
        .eq(1)
        .invoke('text')
        .invoke('trim')
        .should('equal', this.pageOneFirstRecord)
    })

    // CHECKBOXES

    // wait for results
    cy.get('gn-ui-results-table')
      .find('[data-cy="resultItemTitle"]')
      .should('exist')

    cy.step(
      'should show the correct amount of selected records when they are selected'
    )
    cy.get('gn-ui-results-table')
      .find('.table-row-cell gn-ui-checkbox')
      .as('checkboxes')
    cy.get('@checkboxes').eq(0).click()
    cy.get('@checkboxes').eq(1).click()
    cy.get('@checkboxes').eq(2).click()
    cy.get('[data-test=selected-count]').contains('3 selected')

    // clear selection
    cy.get('gn-ui-results-table')
      .find('.table-row-cell gn-ui-checkbox')
      .each((checkbox, i) => {
        if (i < 3) {
          cy.wrap(checkbox).click()
        }
      })

    cy.step('should show nothing when none are selected')
    cy.get('[data-cy=records-information]').should(
      'not.have.descendants',
      '[data-test=selected-count]'
    )

    // SORTING

    cy.step('should order the result list on click')
    const firstTitleShouldContain = (title: string) =>
      cy
        .get('gn-ui-results-table [data-cy="resultItemTitle"]')
        .first()
        .should('contain.text', title)
    cy.get('.table-header-cell').eq(1).click()
    cy.url().should('include', 'sort=resourceTitleObject.default.keyword')
    firstTitleShouldContain('Accroches vélos MEL')
    cy.get('.table-header-cell').eq(1).click()
    cy.url().should('include', 'sort=-resourceTitleObject.default.keyword')
    firstTitleShouldContain('Zones de collecte de déchets')
  })

  it('should open the account settings', () => {
    cy.step('should navigate to the account settings page')
    cy.get('md-editor-sidebar')
      .find('[data-cy=account-link]')
      .invoke('removeAttr', 'target')
      .click()
    cy.url().should('include', '/admin.console')
  })

  it('should display the author and the publication status', () => {
    // wait for results
    cy.get('gn-ui-results-table')
      .find('[data-cy="resultItemTitle"]')
      .should('exist')

    // create a draft record, modify the abstract
    cy.get('[data-cy="create-record"]').click()
    cy.editor_readFormUniqueIdentifier().then((uuid) => {
      newRecordUuid = uuid as string
    })
    cy.get('gn-ui-form-field[ng-reflect-model=abstract] textarea')
      .as('abstractField')
      .focus()
    cy.get('@abstractField').type('record abstract')
    cy.editor_findDraftInLocalStorage()

    cy.go('back')

    // wait for the record to show up
    cy.get('gn-ui-results-table')
      .find('[data-cy="table-row"]')
      .first()
      .as('record')
    cy.get('@record')
      .find('[data-cy="resultItemTitle"]')
      .first()
      .invoke('text')
      .should('eq', 'My dataset')

    cy.step('should display the right info for unpublished records')
    cy.get('@record')
      .children('div')
      .eq(4)
      .find('span')
      .invoke('text')
      .should('eq', 'admin admin')
    cy.get('@record')
      .children('div')
      .eq(5)
      .should('include.text', 'Not published')
    cy.get('@record').children('div').eq(6).should('contain', ' - ')

    cy.step('should display the right info for published records')
    cy.get('md-editor-dashboard-menu').find('a').eq(1).click()
    // sort by title, as the default order depends on the indexing
    cy.get('md-editor-my-records').find('.table-header-cell').eq(1).click()
    cy.get('md-editor-my-records')
      .find('[data-cy-title="Accroches vélos MEL"]')
      .as('record')
    cy.get('@record')
      .children('div')
      .eq(4)
      .find('span')
      .invoke('text')
      .should('eq', 'admin admin')
    cy.get('@record')
      .children('div')
      .eq(5)
      .find('span')
      .should('include.text', 'Published')
    cy.get('@record').children('div').eq(6).should('not.contain', ' - ')
  })

  it('should only list the records of the user in "my records"', () => {
    // navigate
    cy.get('md-editor-dashboard-menu').find('a').eq(1).click()

    cy.step('should only display records I own')
    cy.get('gn-ui-results-table')
      .find('[data-cy="table-row"]')
      .find('ng-icon')
      .next()
      .should('contain', 'admin admin')

    cy.step('should display the correct amount of records')
    cy.get('gn-ui-results-table')
      .find('[data-cy="table-row"]')
      .should('have.length', '15')

    cy.get('gn-ui-results-table')
      .find('[data-cy="resultItemTitle"]')
      .first()
      .invoke('text')
      .as('firstRecordTitle')

    cy.step('should sort the records by title')
    cy.get('gn-ui-results-table').find('.table-header-cell').eq(1).click()
    cy.then(function () {
      cy.get('gn-ui-results-table')
        .find('[data-cy="resultItemTitle"]')
        .first()
        .invoke('text')
        .should('not.eq', this.firstRecordTitle)
    })
  })

  it('should keep the page of the list', () => {
    const recordOfPageTwo =
      '[data-cy-title="Leitungskataster Fernwärme AEW Energie AG"] [data-cy="resultItemTitle"]'

    cy.step('should stay on page 2 when coming back from a record')
    cy.visit(
      '/catalog/search?_sort=resourceTitleObject.default.keyword&_page=2'
    )
    cy.get('gn-ui-results-table').find(recordOfPageTwo).click()
    cy.url().should('include', '/edit/')
    cy.go('back')
    cy.get('gn-ui-results-table').find(recordOfPageTwo).should('exist')
    cy.url().should('include', '_page=2')
    checkCurrentPage(2)

    cy.step('should go back to page 1 when the search changes')
    cy.get('gn-ui-fuzzy-search gn-ui-autocomplete').type('de{enter}')
    cy.url().should('include', 'q=de').and('not.include', '_page')
    checkCurrentPage(1)

    cy.step('should go to page 2 of the new search')
    cy.get('gn-ui-pagination-buttons').find('[data-test="page-2"]').click()
    cy.url().should('include', 'q=de').and('include', '_page=2')
    checkCurrentPage(2)

    cy.step('should open the same page of the same search from the URL')
    cy.reload()
    cy.get('gn-ui-results-table')
      .find('[data-cy="resultItemTitle"]')
      .should('exist')
    cy.url().should('include', 'q=de').and('include', '_page=2')
    checkCurrentPage(2)
    cy.get('gn-ui-autocomplete input').should('have.value', 'de')
  })

  it('should search all the records and the records of the user', () => {
    function checkDashboardFiltered() {
      cy.get('gn-ui-fuzzy-search gn-ui-autocomplete').type(
        '{selectall}{del}velo{enter}'
      )
      cy.get('gn-ui-interactive-table')
        .find('[data-cy="table-row"]')
        .should('have.length', '1')
    }
    function checkAutocompleteSelected() {
      cy.get('gn-ui-fuzzy-search gn-ui-autocomplete').type(
        '{selectall}{del}velo'
      )
      cy.get('mat-option').first().click()
      cy.url().should('include', '/edit/accroche_velos')
      cy.go('back')
      cy.url().should('not.include', '/edit/accroche_velos')
    }

    // allRecords search input
    cy.step('should filter the dashboard based on the search input')
    checkDashboardFiltered()

    cy.step('should navigate to the record selected in the autocomplete')
    checkAutocompleteSelected()

    cy.step('should clear the search input when navigating to my records')
    cy.get('gn-ui-fuzzy-search gn-ui-autocomplete').type('velo')
    cy.get('md-editor-dashboard-menu').find('a').eq(1).click()
    cy.url().should('include', '/my-space/my-records')
    cy.get('gn-ui-fuzzy-search gn-ui-autocomplete input').should(
      'have.value',
      ''
    )

    // myRecords search input
    cy.visit('/my-space/my-records')

    cy.step('should filter the dashboard based on the search input')
    checkDashboardFiltered()

    cy.step('should navigate to the record selected in the autocomplete')
    checkAutocompleteSelected()

    cy.step('should clear the search input when navigating to all records')
    cy.get('gn-ui-fuzzy-search gn-ui-autocomplete').type('velo')
    cy.get('md-editor-dashboard-menu').find('a').first().click()
    cy.url().should('include', '/catalog/search')
    cy.get('gn-ui-autocomplete input').should('have.value', '')

    cy.step('should allow to search in the entire catalog')
    cy.get('gn-ui-fuzzy-search gn-ui-autocomplete').type('mat{enter}')
    cy.get('gn-ui-interactive-table')
      .find('[data-cy="table-row"]')
      .should('have.length', '1')
    cy.url().should('include', '/search?q=mat')
    cy.url().should('not.include', 'owner')

    cy.step('should not show the feature catalog')
    cy.get('gn-ui-autocomplete').type('{selectall}{del}catalog')
    cy.get('mat-option').should('not.contain.text', 'Feature Catalog')
  })

  describe('search filters', () => {
    function selectUser(index = 0, openDropdown = true) {
      if (openDropdown) {
        cy.get('md-editor-search-filters').find('gn-ui-button').first().click()
      }
      cy.get('.cdk-overlay-container')
        .find('input[type="checkbox"]')
        .eq(index)
        .check()
    }
    function deselectUsers(openDropdown = true) {
      if (openDropdown) {
        cy.get('md-editor-search-filters').find('gn-ui-button').first().click()
      }
      cy.get('.cdk-overlay-container')
        .find('input[type="checkbox"]')
        .each(($checkbox) => cy.wrap($checkbox).uncheck())
    }
    function selectDateRange() {
      cy.get('[data-test="start-date-calendar"]').as('startCalendar')
      cy.get('@startCalendar')
        .find('mat-calendar-header button')
        .first()
        .click()
      cy.get('@startCalendar').contains('button', '2024').click()
      cy.get('@startCalendar').contains('button', 'AUG').click()
      cy.get('@startCalendar')
        .find('mat-month-view')
        .contains('button', '1')
        .click()
      // picking the start date unfolds the "to" calendar, which starts at the start date
      cy.get('[data-test="end-date-calendar"]')
        .find('mat-month-view')
        .contains('button', '30')
        .click()
      // the panel stays open so that either bound can still be changed
      cy.clickOnBody()
    }
    /** the bounds are typeable; e2e runs in English, so MM/DD/YYYY */
    function typeDateRange(start: string, end: string) {
      if (start !== null) {
        cy.get('[data-test="start-date-input"]').clear()
        cy.get('[data-test="start-date-input"]').type(`${start}{enter}`)
      }
      if (end !== null) {
        cy.get('[data-test="end-date-input"]').clear()
        cy.get('[data-test="end-date-input"]').type(`${end}{enter}`)
      }
      cy.clickOnBody()
    }
    function checkFilterByChangeDate() {
      cy.get('gn-ui-interactive-table')
        .find('[data-cy="table-row"]')
        .should('have.length', '1')
      cy.get('gn-ui-results-table')
        .find('[data-cy="resultItemTitle"]')
        .each(($resultItemTitle) => {
          cy.wrap($resultItemTitle)
            .invoke('text')
            .should('eq', 'Accroches vélos MEL')
        })
    }
    it('should filter all the records by editor and by date', () => {
      cy.step('should contain filter component with three search filters')
      cy.get('md-editor-search-filters')
        .find('gn-ui-button')
        .should('have.length', 3)

      cy.step('should filter the record list by user (Barbara Roberts)')
      selectUser(1)
      cy.get('gn-ui-interactive-table')
        .find('[data-cy="table-row"]')
        .should('have.length', '5')
      cy.get('gn-ui-results-table')
        .find('[data-cy="ownerInfo"]')
        .each(($ownerInfo) => {
          cy.wrap($ownerInfo).invoke('text').should('eq', 'Barbara Roberts')
        })

      cy.step('should filter the record list by last update (changeDate)')
      deselectUsers(false)
      cy.clickOnBody()
      cy.get('md-editor-search-filters').find('gn-ui-button').eq(1).click()
      selectDateRange()
      checkFilterByChangeDate()

      cy.step(
        'should display the expand icon for the date range dropdown correctly'
      )
      cy.get('md-editor-search-filters')
        .find('gn-ui-date-range-dropdown [data-test="dropdown-toggle"]')
        .should('have.attr', 'ng-reflect-name', 'matExpandMore')
      cy.get('md-editor-search-filters').find('gn-ui-button').eq(1).click()
      cy.get('md-editor-search-filters')
        .find('gn-ui-date-range-dropdown [data-test="dropdown-toggle"]')
        .should('have.attr', 'ng-reflect-name', 'matExpandLess')

      cy.step('should clear both bounds at once')
      cy.clickOnBody()
      cy.get('md-editor-search-filters')
        .find('gn-ui-date-range-dropdown [data-test="dropdown-clear"]')
        .click()
      cy.get('gn-ui-interactive-table')
        .find('[data-cy="table-row"]')
        .should('have.length.greaterThan', 1)

      cy.step('should filter from a date range typed with the keyboard')
      cy.get('md-editor-search-filters').find('gn-ui-button').eq(1).click()
      typeDateRange('08/01/2024', '08/30/2024')
      checkFilterByChangeDate()

      cy.step('should filter on an open interval with only a start date')
      cy.get('md-editor-search-filters').find('gn-ui-button').eq(1).click()
      cy.get('[data-test="end-date-input"]').clear()
      cy.get('[data-test="end-date-input"]').type('{enter}')
      cy.clickOnBody()
      // the badge shows the missing bound as an ellipsis
      cy.get('gn-ui-search-filters-summary')
        .find('gn-ui-badge')
        .invoke('text')
        .should('eq', '08/01/2024 - …')
      // and a single set bound still counts as one active filter
      cy.get('md-editor-search-filters')
        .find('gn-ui-date-range-dropdown .selected-count')
        .invoke('text')
        .should('eq', ' 1 ')
    })
    it('should filter the records of the user by date', () => {
      cy.visit('/my-space/my-records')

      cy.step('should contain filter component with two search filters')
      cy.get('md-editor-search-filters')
        .find('gn-ui-button')
        .should('have.length', 2)

      cy.step('should filter the record list by last update (changeDate)')
      cy.get('md-editor-search-filters').find('gn-ui-button').first().click()
      selectDateRange()
      checkFilterByChangeDate()
    })
    it('should summarize the active filters on all the records', () => {
      cy.step('should not display anything without selected filters')
      cy.get('gn-ui-search-filters-summary-item').should('not.exist')

      // SELECTING USERS
      selectUser(1)

      cy.step('should display a label for badges of selected users')
      cy.get('gn-ui-search-filters-summary')
        .find('[data-cy="filterSummaryLabel"]')
        .invoke('text')
        .should('eq', 'Editor: ')

      cy.step('should display the badge for a selected user')
      cy.get('gn-ui-search-filters-summary')
        .find('gn-ui-badge')
        .should('have.length', 1)
      cy.get('gn-ui-search-filters-summary')
        .find('gn-ui-badge')
        .invoke('text')
        .should('eq', 'Barbara Roberts')

      cy.step('should display a second badge for a second selected user')
      selectUser(0, false)
      cy.clickOnBody()
      cy.get('gn-ui-search-filters-summary')
        .find('gn-ui-badge')
        .should('have.length', 2)
      cy.get('gn-ui-search-filters-summary')
        .find('gn-ui-badge')
        .eq(1)
        .invoke('text')
        .should('eq', 'admin admin')

      cy.step('should remove one of two badges when a badge cross is clicked')
      cy.get('gn-ui-search-filters-summary')
        .find('gn-ui-badge')
        .eq(0)
        .find('ng-icon')
        .click()
      cy.get('gn-ui-search-filters-summary')
        .find('gn-ui-badge')
        .should('have.length', 1)

      // SELECTING DATE RANGE
      deselectUsers()
      cy.clickOnBody()
      cy.get('md-editor-search-filters').find('gn-ui-button').eq(1).click()
      selectDateRange()

      cy.step('should display a label for the date range')
      cy.get('gn-ui-search-filters-summary')
        .find('[data-cy="filterSummaryLabel"]')
        .invoke('text')
        .should('eq', 'Updated: ')

      cy.step('should display the badge for the selected date range')
      cy.get('gn-ui-search-filters-summary')
        .find('gn-ui-badge')
        .invoke('text')
        .should('eq', '08/01/2024 - 08/30/2024')

      cy.step('should remove the badge when the badge cross is clicked')
      cy.clickOnBody()
      cy.get('gn-ui-search-filters-summary')
        .find('gn-ui-badge')
        .find('ng-icon')
        .click()
      cy.get('gn-ui-search-filters-summary')
        .find('gn-ui-badge')
        .should('not.exist')

      // SELECTING MULTIPLE FILTERS (users and date range)
      selectUser(0)
      cy.clickOnBody()
      cy.get('md-editor-search-filters').find('gn-ui-button').eq(1).click()
      selectDateRange()

      cy.step('should display both badges')
      cy.get('gn-ui-search-filters-summary')
        .find('gn-ui-badge')
        .should('have.length', 2)

      cy.step('should clear all filters when the clear button is clicked')
      cy.get('gn-ui-search-filters-summary').find('button').last().click()
      cy.get('gn-ui-search-filters-summary')
        .find('gn-ui-badge')
        .should('have.length', 0)
      cy.get('gn-ui-search-filters-summary-item').should('not.exist')
    })
    it('should summarize the active filters on the records of the user', () => {
      cy.visit('/my-space/my-records')

      cy.step('should not display anything without selected filters')
      cy.get('gn-ui-search-filters-summary-item').should('not.exist')

      // SELECTING DATE RANGE

      cy.get('md-editor-search-filters').find('gn-ui-button').eq(0).click()
      selectDateRange()

      cy.step('should display a label for the date range')
      cy.get('gn-ui-search-filters-summary')
        .find('[data-cy="filterSummaryLabel"]')
        .invoke('text')
        .should('eq', 'Updated: ')

      cy.step('should display the badge for the selected date range')
      cy.get('gn-ui-search-filters-summary')
        .find('gn-ui-badge')
        .invoke('text')
        .should('eq', '08/01/2024 - 08/30/2024')

      cy.step('should remove the badge when the badge cross is clicked')
      cy.clickOnBody()
      cy.get('gn-ui-search-filters-summary')
        .find('gn-ui-badge')
        .find('ng-icon')
        .click()
      cy.get('gn-ui-search-filters-summary')
        .find('gn-ui-badge')
        .should('not.exist')
    })
  })
})

describe('dashboard of a user who is not admin', () => {
  beforeEach(() => {
    cy.login('barbie', 'p4ssworD_', false)
    cy.visit('/')
  })

  it('should only let the user edit the records of their organization', () => {
    // sort by title, so that the record is on the first page
    cy.get('gn-ui-results-table').find('.table-header-cell').eq(1).click()

    cy.step('should not have edit rights on other organization records')
    cy.get('gn-ui-results-table')
      .find('[data-cy-title="Accroches vélos MEL"]')
      .as('otherOrgRecord')
    cy.get('@otherOrgRecord')
      .children('div')
      .eq(4)
      .find('span')
      .invoke('text')
      .should('eq', 'admin admin')
    cy.get('@otherOrgRecord').should(
      'have.attr',
      'title',
      'You are not an editor of the allowed groups'
    )
    cy.get('@otherOrgRecord').children('div').eq(2).click()
    cy.url().should('include', '/catalog/')
    cy.get('@otherOrgRecord').find('[data-test="record-menu-button"]').click()
    cy.get('[data-test="record-menu-delete-button"]')
      .find('button')
      .should('be.disabled')
    cy.get('body').click()

    // sort by owner
    cy.get('gn-ui-results-table').find('.table-header-cell').eq(3).click()

    cy.step('should have edit rights on their organization records')
    cy.get('gn-ui-results-table')
      .find('[data-cy="table-row"]')
      .first()
      .as('firstRecord')
    cy.get('@firstRecord')
      .children('div')
      .eq(4)
      .find('span')
      .invoke('text')
      .should('eq', 'Barbara Roberts')
    cy.get('@firstRecord').children('div').eq(2).click()
    cy.url().should('include', '/edit/')

    cy.step(
      'should not allow the user to directly access other organization records and let them go back to the catalog'
    )
    cy.visit('/edit/accroche_velos')
    cy.get('md-editor-page-error').should('be.visible')
    cy.get('md-editor-page-error').find('a').click()
    cy.url().should('include', '/catalog/search')
  })
})

describe('authentication', () => {
  it('should redirect an anonymous user to the login page', () => {
    cy.step('should redirect to the login page')
    cy.visit('/')
    cy.url().should('include', '/catalog.signin?redirect=')
  })

  it('should log out', () => {
    cy.login('admin', 'admin', false)
    cy.visit('/catalog/search')

    // wait for results
    cy.get('gn-ui-results-table')
      .find('[data-cy=table-row]')
      .should('have.length.above', 1)

    cy.step('should log out the user')
    cy.get('gn-ui-avatar').should('be.visible')
    cy.get('md-editor-sidebar').find('[data-cy=logout-button]').click()
    cy.url().should('include', '/catalog.signin?redirect=')
    cy.get('gn-ui-avatar').should('not.exist')
  })
})
