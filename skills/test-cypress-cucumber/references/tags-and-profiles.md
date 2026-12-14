# Tags & Profiles

## Contents

- [Tags in Feature Files](#tags-in-feature-files)
- [Regression Execution Strategy](#regression-execution-strategy)
- [Tags by Scenario Type](#tags-by-scenario-type)
- [Tags by Regression Type (Run Level Tags)](#tags-by-regression-type-run-level-tags)
- [Regression Scope](#regression-scope)
- [Cypress Tag Configuration](#cypress-tag-configuration)
- [package.json Scripts (Profiles)](#packagejson-scripts-profiles)
- [Running Profiles](#running-profiles)
- [Single-feature runs](#single-feature-runs)
- [Tag Expressions (CLI)](#tag-expressions-cli)
- [Parallel Execution](#parallel-execution)
- [Quick Reference](#quick-reference)

Controlling which scenarios run using Cucumber tags and Cypress tag filtering via `@badeball/cypress-cucumber-preprocessor`.

---

Use `@manual` on manual scenarios in mixed feature files, keeping their documentation and tester
checklist next to automated scenarios. Every automated filter, including CLI overrides, must
include `not @manual`. Preserve existing exclusions and parenthesize `or` groups. For the
optional pending hook and runner behavior, see [manual scenarios](hooks-and-commands.md#manual-scenarios).
Run `npm run typecheck:e2e` and `npm run lint:e2e` before scenario verification in the owning
app or required multi-app workspace package.

## Tags in Feature Files

Tags are applied with `@` prefix. They cascade from Feature to all its Scenarios.

```gherkin
@checkout @regression          ← inherited by ALL scenarios in this feature
Feature: Checkout Flow

  @smoke                       ← this scenario also gets @checkout and @regression
  Scenario: Complete checkout with credit card
    Given the user has items in the cart
    When the user completes the checkout with a valid credit card
    Then the order confirmation page should be displayed

  @wip                         ← work in progress — excluded from CI
  Scenario: Checkout with PayPal
    ...

  @negative @edge-case
  Scenario: Checkout fails with expired card
    ...
```

**Recommended tag taxonomy:**

| Category | Tags | Purpose |
|----------|------|---------|
| Domain | `@auth`, `@checkout`, `@catalog`, `@profile`, `@orders` | What area the test covers |
| Run level | `@smoke`, `@sanity`, `@regression` | When the test should run (see strategy below) |
| Automation | `@manual` | Descriptive checks performed by a tester; excluded from automation |
| Status | `@wip`, `@skip` | Development/stability state |
| Scenario type | `@happy-path`, `@edge-case`, `@fail-fast`, `@error-handling` | Nature of the test case |
| Outcome | `@negative`, `@positive` | Indicates whether the scenario is expected to fail or succeed |
| Quality | `@a11y`, `@security`, `@performance`, `@flaky`, `@contract` | Indicates quality-related aspects of the scenario |

Use granular tags (@happy-path, @edge-case, @error-handling, @fail-fast) to distinguish the focus of negative scenarios.
Combine these with execution-level tags (@smoke, @sanity, @regression) and quality-related tags (@a11y, @flaky, etc.).
Add @negative / @positive for quick classification and CI filtering.

> Every scenario should have at least one domain tag and one run-level tag.

---

## Regression Execution Strategy

Three layered levels with **cumulative inclusion** — each level includes all scenarios from the level above:

| Tag | Scope | When to use |
|-----|-------|-------------|
| `@smoke` | ~2–3 per spec | Happy path: component/page renders and responds. Required on every spec. Runs on every deploy gate. |
| `@sanity` | ~4–6 per spec | Basic validations, variations, and some error scenarios. Runs on major deploys. |
| `@regression` | ~4–8 per spec | Variants, state transitions, keyboard interaction. |

**Inclusion rule:**

```
test:e2e:smoke -> @smoke and not @manual
test:e2e:sanity -> (@smoke or @sanity) and not @manual
test:e2e:regression -> (@smoke or @sanity or @regression) and not @manual
```

**Tagging rule:** every spec file must have at least `@smoke` scenarios. Add `@sanity` and `@regression` for broader coverage.

---

## Tags by Scenario Type

Use the following labels to tag scenarios as appropriate:

- `@happy-path` – Happy Path (main): Primary flow, no errors or deviations. The "happy path".
- `@edge-case` – Edge cases: Extreme or unusual conditions (empty lists, max values, future dates).
- `@fail-fast` – Fail fast: Scenarios designed to quickly detect failures.
- `@error-handling` – Error handling: Scenarios that test the system's response to errors.
- `@critical` – Happy Path (critical): Most important business functionalities (payment, login, registration).
- `@variation` – Variations: Small variations of the happy path (e.g., different payment method, field order).
- `@negative` – Negative: Invalid inputs, incorrect flows, error conditions. A group of tests that verify that the system responds correctly to invalid inputs, prohibited actions, or expected errors. Although it partially overlaps with @validation and @error, @negative is a broader and more industry-standard term.
- `@error` – Error handling: Any scenario that triggers a controlled error (validation, timeout, 4xx/5xx).
- `@validation` – Error handling: Form validation errors (empty fields, incorrect format).
- `@api-error` – Error handling: Simulated API errors (500, 404, timeout).
- `@recovery` – Error handling: Ability to recover after an error (e.g., retry payment).
- `@boundary` – Edge cases (limits): Boundary values (minimum, maximum, field length).
- `@empty-state` – Edge cases (data): Specific lack of data (empty cart, no results).
- `@cross-browser` – Cross‑browser: Tests that must run on multiple browsers (Chrome, Firefox, Safari).
- `@ui` – User Interface: Any interface aspect (responsive, design, visual elements, layout). Includes mobile-specific tests (responsive design, gestures).
- `@a11y` – Accessibility: Accessibility tests (contrast, ARIA labels, keyboard navigation).
- `@integration` – Integration: Integration points with external APIs, databases, queues.
- `@performance` – Performance: Load times, slow pagination, heavy requests.
- `@slow` – Slow: Tests that take >10s. Excluded from fast regression runs.
- `@setup` – Setup / Teardown: Data preparation or cleanup (should not run as a real test).
- `@security` – Security: Security-related tests (authentication, authorization, injections, etc.).
- `@contract` – Contract: Tests that verify API contracts, schemas, and expected responses.
- `@wip` – Work in progress: Scenarios that are still under development and should be excluded from CI.
- `@skip` – Skip: Scenarios that should be temporarily skipped and not executed.

---

## Tags by Regression Type (Run Level Tags)

- **`@smoke`** → Only the most critical tests that verify the system is not "broken" (main happy paths).
- **`@sanity`** → A broader set that includes variations, basic validations, and some errors, but without edge cases or slow tests.
- **`@regression`** → Complete suite covering all functionalities, edge cases, integrations, security, accessibility, etc.

## Regression Scope

| Tag | `@smoke` | `@sanity` | `@regression` |
|----------|:--------:|:---------:|:-------------:|
| `@happy` | ✅ | ✅ | ✅ |
| `@critical` | ✅ | ✅ | ✅ |
| `@variation` | ❌ | ✅ | ✅ |
| `@negative` | ❌ | ✅ | ✅ |
| `@validation` | ❌ | ✅ | ✅ |
| `@error` | ❌ | ✅ | ✅ |
| `@api-error` | ❌ | ❌ | ✅ |
| `@recovery` | ❌ | ❌ | ✅ |
| `@edge` | ❌ | ❌ | ✅ |
| `@boundary` | ❌ | ❌ | ✅ |
| `@empty-state` | ❌ | ❌ | ✅ |
| `@cross-browser` | ❌ | ❌ | ✅ |
| `@ui` | ❌ | ❌ | ✅ |
| `@a11y` | ❌ | ❌ | ✅ |
| `@integration` | ❌ | ❌ | ✅ |
| `@performance` | ❌ | ❌ | ✅* |
| `@slow` | ❌ | ❌ | ✅* |
| `@security` | ❌ | ❌ | ✅ |
| `@setup` | ❌ | ❌ | ❌ |

> `@performance` and `@slow` are often run in separate pipelines due to their duration.
> `@setup` should not be run as a real test and is excluded from all types.

---

## Cypress Tag Configuration

Tags are configured in `cypress.config.ts` and passed via environment variables:

```typescript
// cypress.config.ts
import { defineConfig } from 'cypress';
import { addCucumberPreprocessorPlugin } from '@badeball/cypress-cucumber-preprocessor';
import { createEsbuildPlugin } from '@badeball/cypress-cucumber-preprocessor/esbuild';
import createBundler from '@bahmutov/cypress-esbuild-preprocessor';

export default defineConfig({
  e2e: {
    specPattern: 'tests/e2e/features/**/*.feature',
    async setupNodeEvents(on, config) {
      await addCucumberPreprocessorPlugin(on, config);
      on('file:preprocessor', createBundler({ plugins: [createEsbuildPlugin(config)] }));
      return config; // ALWAYS return config
    },
    env: {
      // Default tag — override via CLI with --env tags='@smoke and not @manual'
      tags: 'not @manual',
      filterSpecs: true,   // Skip feature files that don't match tags (performance)
      omitFiltered: true,  // Omit filtered scenarios from report
    },
  },
});
```

### Alternative: preprocessor rc file

`filterSpecs` / `omitFiltered` can also be set in a dedicated `.cypress-cucumber-preprocessorrc.json` instead of the `env` block:

```json
// .cypress-cucumber-preprocessorrc.json
{
  "filterSpecs": true,
  "omitFiltered": true
}
```

- `filterSpecs: true` — skip feature files with no matching scenarios before running (faster startup on large suites)
- `omitFiltered: true` — hide filtered-out specs from the Cypress runner UI

---

## package.json Scripts (Profiles)

```json
{
  "scripts": {
    "typecheck:e2e": "tsc --noEmit --project tsconfig.e2e.json",
    "lint:e2e": "eslint tests/e2e",
    "test:e2e": "cypress run",
    "test:e2e:open": "cypress open",
    "test:e2e:smoke": "cypress run --env tags='@smoke and not @manual'",
    "test:e2e:sanity": "cypress run --env tags='(@smoke or @sanity) and not @manual'",
    "test:e2e:regression": "cypress run --env tags='(@smoke or @sanity or @regression) and not @manual'",
    "test:e2e:wip": "cypress run --env tags='@wip and not @manual'",
    "test:e2e:single": "cypress run --spec",
    "test:e2e:headed": "cypress run --headed",
    "test:e2e:report": "node cucumber-html-report.js"
  }
}
```

---

## Running Profiles

```bash
# Static verification before scenario execution
npm run typecheck:e2e
npm run lint:e2e

# Happy-path gate — runs on every deploy (~2–3 scenarios per spec)
npm run test:e2e:smoke

# Sanity — smoke + variants/state
npm run test:e2e:sanity

# Full regression — all non-wip scenarios
npm run test:e2e:regression

# Ad-hoc tag filter from CLI
npx cypress run --env tags='@checkout and not @wip and not @manual'

# Run against a different environment
CYPRESS_BASE_URL=https://staging.example.com npm run test:e2e:smoke

# Run with browser visible (headed)
npm run test:e2e:headed

# Run a single feature file — see Single-feature runs
npm run test:e2e:single -- tests/e2e/features/checkout.feature
```

---

## Single-feature runs

Use `test:e2e:single` during ATDD, implementation, and debugging to run one `.feature` file
without adding selection tags such as `@HU-123` to it. Keep `--spec` last in the script, so the
path passed to it becomes the option's value:

```json
{
  "scripts": {
    "test:e2e:single": "cypress run --spec"
  }
}
```

The script passes no `--env tags`, so the `env.tags` of `cypress.config.ts` applies and keeps
`not @manual` and any existing exclusion, such as `not @wip`; with `filterSpecs` and
`omitFiltered`, filtered scenarios are left out. Pass a path resolved from the package root that
also matches `specPattern`, or Cypress reports `Can't run because no spec files were found`.
Without a path, Cypress stops with `option '-s, --spec <spec>' argument missing`.

```bash
# One feature
npm run test:e2e:single -- tests/e2e/features/auth/login.feature
pnpm test:e2e:single tests/e2e/features/auth/login.feature

# Check its bindings without running steps; a missing step implementation fails the run
npm run test:e2e:single -- tests/e2e/features/auth/login.feature --env dryRun=true

# From a monorepo root, filter the owning package
pnpm --filter <package-name> run test:e2e:single tests/e2e/features/auth/login.feature

# Target an app served elsewhere (PowerShell: $env:CYPRESS_BASE_URL="http://localhost:4173" first)
CYPRESS_BASE_URL=http://localhost:4173 npm run test:e2e:single -- tests/e2e/features/auth/login.feature
```

`@badeball/cypress-cucumber-preprocessor` has no line or name filter, so a single-feature run
executes every automated scenario in the file. To isolate one scenario while debugging, tag it
`@focus` temporarily and remove the tag before committing: a committed `@focus` or `@only`
restricts every run of that feature to the tagged scenarios.

---

## Tag Expressions (CLI)

Cypress passes tag expressions directly to `@badeball/cypress-cucumber-preprocessor`:

```bash
# AND — must have both tags
npx cypress run --env tags='@checkout and @smoke and not @manual'

# OR — either tag
npx cypress run --env tags='(@smoke or @sanity) and not @manual'

# NOT — exclude a tag
npx cypress run --env tags='not @wip and not @manual'

# Complex expression
npx cypress run --env tags='((@smoke or @sanity or @regression) and not @wip) and not @manual'
```

---

## Parallel Execution

Cypress parallelism requires **Cypress Cloud** or running multiple terminal sessions pointing to different spec subsets.

```bash
# Via Cypress Cloud (paid) — distribute specs across CI machines
npx cypress run --record --parallel --ci-build-id $BUILD_ID

# Manual split — two terminals, different tag groups
# Terminal 1:
npx cypress run --env tags='@auth and not @manual'
# Terminal 2:
npx cypress run --env tags='@checkout and not @manual'
```

**Parallel gotchas:**

| Issue | Solution |
|-------|---------|
| Shared test state between workers | Each Cypress process is isolated — no shared state |
| `cy.session()` not shared between workers | Re-authenticate per worker; use `cy.session()` to cache per worker |
| Flaky tests amplified by parallelism | Fix flakiness before enabling parallel |
| Report merging | Use `cucumber-json` reporter + merge JSONs before generating HTML |

---

## Quick Reference

| Goal | Command |
|------|---------|
| Happy-path gate | `npm run test:e2e:smoke` — `@smoke and not @manual` |
| Sanity regression | `npm run test:e2e:sanity` — `(@smoke or @sanity) and not @manual` |
| Full regression | `npm run test:e2e:regression` — `(@smoke or @sanity or @regression) and not @manual` |
| Filter by tag (CLI) | `npx cypress run --env tags='@checkout and not @wip and not @manual'` |
| Exclude a tag | `--env tags='not @wip and not @manual'` |
| Combine tags (AND) | `--env tags='@sanity and @auth and not @manual'` |
| Combine tags (OR) | `--env tags='(@smoke or @sanity) and not @manual'` |
| Run single feature | `npm run test:e2e:single -- tests/e2e/features/auth.feature` — uses `env.tags` from config |
| Override base URL | `CYPRESS_BASE_URL=https://staging.example.com npm run test:e2e` |
