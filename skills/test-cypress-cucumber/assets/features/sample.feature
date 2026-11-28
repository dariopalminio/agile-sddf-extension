@auth @smoke
Feature: User authentication
  As a registered user
  I want to sign in to the application
  So that I can access my account

  Background:
    Given the user is on the login page

  @smoke
  Scenario: Successful login with valid credentials
    When the user enters valid credentials
    Then the user should be redirected to the dashboard
    And the user should see their username in the header

  @regression
  Scenario: Failed login with an incorrect password
    When the user enters an incorrect password
    Then the user should see the error message "Invalid credentials"
    And the user should remain on the login page

  @regression
  Scenario Outline: Failed login with missing fields
    When the user submits the form with email "<email>" and password "<password>"
    Then the user should see a validation error for the "<field>" field

    Examples:
      | email             | password  | field      |
      |                   | password123 | email      |
      | user@example.com  |             | password |
      |                   |             | email      |

  @manual @regression
  Scenario: Review the printed sign-in instructions
    When the tester reviews the printed sign-in instructions
    Then the instructions describe the current sign-in process clearly
