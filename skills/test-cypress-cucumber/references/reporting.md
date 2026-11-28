# Reporting

## JSON Output from Preprocessor

The `@badeball/cypress-cucumber-preprocessor` can emit JSON results after each run. Configure output path in `package.json`:

```json
{
  "cypress-cucumber-preprocessor": {
    "json": {
      "enabled": true,
      "output": "tests/e2e/cucumber-json/cucumber-report.json"
    }
  }
}
```

JSON files accumulate in `tests/e2e/cucumber-json/` — add this directory to `.gitignore`.

## HTML Report with multiple-cucumber-html-reporter

```bash
npm install --save-dev multiple-cucumber-html-reporter
```

`cucumber-html-report.js` (project root):

```javascript
import { generate } from 'multiple-cucumber-html-reporter'

generate({
  jsonDir: 'tests/e2e/cucumber-json',
  reportPath: 'reports/cucumber',
  metadata: {
    browser: { name: 'chrome', version: 'latest' },
    device: 'Local test run',
    platform: { name: process.platform },
  },
  customData: {
    title: 'Run Info',
    data: [
      { label: 'Project', value: 'My App' },
      { label: 'Release', value: process.env.npm_package_version ?? '0.0.0' },
      { label: 'Environment', value: process.env.VITE_ENV ?? 'dev' },
    ],
  },
})
```

Run: `node cucumber-html-report.js`

## Screenshots

Screenshots on failure are captured automatically when `screenshotOnRunFailure: true` is set in `cypress.config.ts`. They land in `tests/e2e/screenshots/` and are embedded in the Cypress run summary.

For custom screenshot attachment in hooks:

```typescript
After(function () {
  if (this.currentTest?.state === 'failed') {
    const title = this.currentTest.title.replace(/\s+/g, '-')
    cy.screenshot(`failure-${title}`)
  }
})
```

## Video Recording

Videos of full runs land in `tests/e2e/videos/` when `video: true`. Add to `.gitignore`:

```
tests/e2e/videos/
tests/e2e/screenshots/
tests/e2e/cucumber-json/
reports/
```

## GitHub Actions — Artifacts

```yaml
- name: Type-check E2E automation
  run: npm run typecheck:e2e
- name: Lint E2E automation
  run: npm run lint:e2e

- name: Run Cypress Cucumber tests
  run: npm run test:e2e:regression

- name: Generate HTML report
  if: always()
  run: node cucumber-html-report.js

- uses: actions/upload-artifact@v4
  if: always()
  with:
    name: cucumber-report
    path: |
      reports/cucumber/
      tests/e2e/videos/
      tests/e2e/screenshots/
    retention-days: 14
```
