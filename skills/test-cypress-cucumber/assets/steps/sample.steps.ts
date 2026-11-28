import { Given, When, Then } from '@badeball/cypress-cucumber-preprocessor'
import { LoginPage } from '../pages/LoginPage'
import { config } from '../utils/config'

// Arrow functions are correct here: Cypress has no `this`-bound World.
// Selectors come from the Page Object — never inline literals in a step.
// Assertions live only in Then steps.

// ── Given ────────────────────────────────────────────────────────────────────

Given('the user is on the login page', () => {
  cy.visit(LoginPage.url)
})

// ── When ─────────────────────────────────────────────────────────────────────

When('the user enters valid credentials', () => {
  cy.get(LoginPage.emailInput).type(config.testUserEmail)
  cy.get(LoginPage.passwordInput).type(config.testUserPassword, { log: false })
  cy.get(LoginPage.submitButton).click()
})

When('the user enters an incorrect password', () => {
  cy.get(LoginPage.emailInput).type(config.testUserEmail)
  cy.get(LoginPage.passwordInput).type('incorrect-password', { log: false })
  cy.get(LoginPage.submitButton).click()
})

When(
  'the user submits the form with email {string} and password {string}',
  (email: string, password: string) => {
    if (email) cy.get(LoginPage.emailInput).type(email)
    if (password) cy.get(LoginPage.passwordInput).type(password, { log: false })
    cy.get(LoginPage.submitButton).click()
  },
)

// ── Then ─────────────────────────────────────────────────────────────────────

Then('the user should be redirected to the dashboard', () => {
  cy.url().should('include', '/dashboard')
})

Then('the user should see their username in the header', () => {
  cy.get(LoginPage.headerUsername).should('be.visible')
})

Then('the user should see the error message {string}', (message: string) => {
  cy.get(LoginPage.errorMessage).should('contain.text', message)
})

Then('the user should remain on the login page', () => {
  cy.url().should('include', LoginPage.url)
})

Then('the user should see a validation error for the {string} field', (field: string) => {
  cy.get(LoginPage.fieldError(field)).should('be.visible')
})
