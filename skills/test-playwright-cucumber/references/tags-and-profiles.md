# Tags & Profiles

## Contents

- [Tags in Feature Files](#tags-in-feature-files)
- [Regression Execution Strategy](#regression-execution-strategy)
- [Tag Expressions](#tag-expressions)
- [🏷️ Tags by scenario type](#-tags-by-scenario-type)
- [Tags by Regression Types (Run level Tags)](#tags-by-regression-types-run-level-tags)
- [Regression Scope](#regression-scope)
- [cucumber.js — Multi-Profile Configuration](#cucumberjs--multi-profile-configuration)
- [Running Profiles](#running-profiles)
- [Single-feature runs](#single-feature-runs)
- [Parallel Execution](#parallel-execution)
- [Quick Reference](#quick-reference)

Controlling which scenarios run and how, using Cucumber tags and `cucumber.js` profiles.

---

Use `@manual` on manual scenarios in mixed feature files, keeping their documentation and tester
checklist next to automated scenarios. Every automated filter, including CLI overrides, must
include `not @manual`. Preserve existing exclusions and parenthesize `or` groups. For the
optional pending hook and runner behavior, see [manual scenarios](hooks-and-world.md#manual-scenarios).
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
test:e2e:smoke -> @smoke and not @wip and not @manual
test:e2e:sanity -> (@smoke or @sanity) and not @wip and not @manual
test:e2e:regression -> (@smoke or @sanity or @regression) and not @wip and not @manual
```

**Tagging rule:** every spec file must have at least `@smoke` scenarios. Add `@sanity` and `@regression` for broader coverage.
---

## Tag Expressions

Used in `cucumber.js` profiles and CLI to filter scenarios:



Below is a standardised catalogue of **scenario types**, meant to be used as **tags** in Playwright, Cucumber, Cypress and similar tools. It is grouped by category and ordered by how often each type is used in full (`@regression`) versus fast (`@smoke`) regression runs.

---

## 🏷️ Tags by scenario type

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

## Tags by Regression Types (Run level Tags)

- **`@smoke`** → Only the most critical tests that verify the system is not "broken" (main happy paths).
- **`@sanity`** → A broader set that includes variations, basic validations, and some errors, but without reaching edge cases or slow tests.
- **`@regression`** → Complete suite covering all functionalities, edge cases, integrations, security, accessibility, etc.

## Regression Scope

The following table indicates, for each type of regression execution (`@smoke`, `@sanity`, `@regression`), which tags are recommended to run. The decision is aligned with common industry practices:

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

> **Notes:**  
> - `@performance` and `@slow` are often run in separate pipelines (not in the daily regression) due to their duration. They are indicated here as part of `@regression` but can be adjusted according to each team's strategy.  
> - `@setup` should not be run as a real test, so it is excluded from all types.  


## cucumber.js — Multi-Profile Configuration

```javascript
// cucumber.cjs (use .cjs when package.json has "type": "module")
// Uses --loader ts-node/esm for ESM-native TypeScript support
const common = {
  import:       ['tests/e2e/support/hooks.ts', 'tests/e2e/step_definitions/**/*.ts'],
  loader:       ['ts-node/esm'],
  publishQuiet: true,
};

module.exports = {
  // Default — runs everything except @wip
  default: {
    ...common,
    paths:  ['tests/e2e/features/**/*.feature'],
    tags:   'not @wip and not @manual',
    format: [
      'progress',
      'html:tests/e2e/reports/cucumber-report.html',
      'json:tests/e2e/reports/cucumber-report.json',
    ],
  },

  // Smoke — fast happy-path gate, runs on every deploy
  smoke: {
    ...common,
    paths:  ['tests/e2e/features/**/*.feature'],
    tags:   '@smoke and not @wip and not @manual',
    format: [
      'progress',
      'html:tests/e2e/reports/smoke-report.html',
      'json:tests/e2e/reports/smoke-report.json',
    ],
  },

  // Sanity — smoke + variants/state/interaction (@smoke or @sanity)
  sanity: {
    ...common,
    paths:  ['tests/e2e/features/**/*.feature'],
    tags:   '((@smoke or @sanity) and not @wip) and not @manual',
    format: [
      'progress',
      'html:tests/e2e/reports/sanity-report.html',
      'json:tests/e2e/reports/sanity-report.json',
    ],
  },

  // Regression — complete regression, all non-wip scenarios
  regression: {
    ...common,
    paths:  ['tests/e2e/features/**/*.feature'],
    tags:   'not @wip and not @manual',
    format: [
      'progress',
      'html:tests/e2e/reports/regression-report.html',
      'json:tests/e2e/reports/regression-report.json',
    ],
  },

  // CI — all non-wip with JUnit XML for GitHub Actions
  ci: {
    ...common,
    paths:  ['tests/e2e/features/**/*.feature'],
    tags:   'not @wip and not @manual',
    format: [
      'progress',
      'html:tests/e2e/reports/cucumber-report.html',
      'json:tests/e2e/reports/cucumber-report.json',
      'junit:tests/e2e/reports/junit-report.xml',
    ],
  },

  // Single — one feature from the CLI, for ATDD and debugging (no fixed paths)
  single: {
    ...common,
    paths:  [],
    tags:   'not @wip and not @manual',
    format: ['progress'],
  },
};
```

---

## Running Profiles

```bash
# Static verification before scenario execution
npm run typecheck:e2e
npm run lint:e2e

# Happy-path gate — runs on every deploy (~2–3 scenarios per spec)
pnpm test:e2e:smoke

# Sanity regression — smoke + variants/state (~4–8 per spec, includes smoke)
pnpm test:e2e:sanity

# Full regression — all non-wip scenarios (accessibility + edge cases)
pnpm test:e2e:regression

# Default profile (equivalent to regression, uses default report paths)
pnpm test:e2e

# Ad-hoc tag filter from CLI
npx cucumber-js --tags "@button and not @wip and not @manual"

# One feature, or one scenario by line — see Single-feature runs
pnpm test:e2e:single tests/e2e/features/auth/login.feature
pnpm test:e2e:single tests/e2e/features/auth/login.feature:12

# Run against a different environment
BASE_URL=https://staging.example.com pnpm test:bdd:smoke

# Run with browser visible (headed)
pnpm test:e2e:headed

# Run in debug mode (headed + slowMo)
pnpm test:e2e:debug
```

---

## Single-feature runs

Use `test:e2e:single` during ATDD, implementation, and debugging to run one `.feature` file, or
one scenario, without adding selection tags such as `@HU-123` to the feature. The `single`
profile above has no fixed `paths`, so the feature comes from the command line. Add the script
beside the run-level scripts, keeping the environment and loader setup they use:

```json
{
  "scripts": {
    "test:e2e:single": "cross-env TS_NODE_PROJECT=tsconfig.cucumber.json cucumber-js --config cucumber.cjs --profile single"
  }
}
```

Run the `single` profile alone, never through `test:e2e` or beside another profile: Cucumber.js
appends command-line paths to a profile's `paths` and joins merged tag expressions with `and`,
so a profile with a feature glob would also run the whole suite. Always pass a path; without
one, Cucumber.js falls back to its default `features/` directory. The profile keeps
`not @wip and not @manual`, so a scenario you are driving to green must not carry `@wip`.

```bash
# One feature — the path is resolved from the package root
pnpm test:e2e:single tests/e2e/features/auth/login.feature

# One scenario — append the line of its Scenario: (or of an Examples row)
pnpm test:e2e:single tests/e2e/features/auth/login.feature:12

# Check the feature's bindings without running its steps
pnpm test:e2e:single tests/e2e/features/auth/login.feature --dry-run

# npm needs -- before the arguments; from a monorepo root, filter the owning package
npm run test:e2e:single -- tests/e2e/features/auth/login.feature
pnpm --filter <package-name> run test:e2e:single tests/e2e/features/auth/login.feature

# Target an app served elsewhere (PowerShell: $env:BASE_URL="http://localhost:4173" first)
BASE_URL=http://localhost:4173 pnpm test:e2e:single tests/e2e/features/auth/login.feature
```

---

## Parallel Execution

Add `parallel` to any profile in `cucumber.js`:

```javascript
regression: {
  ...common,
  parallel: 4,   // 4 worker processes
  // ...
}
```

Or via CLI:
```bash
npx cucumber-js --parallel 4
```

**How it works:** Each worker is a separate Node.js process. Scenarios (not steps) are distributed across workers. Each worker has its own `World` instance — there is no shared state between workers.

**Parallel gotchas:**

| Issue | Solution |
|-------|---------|
| `BeforeAll`/`AfterAll` run once **per worker**, not globally | Use external resource (DB/API) for true global setup |
| Port conflicts if your app starts per-worker | Use a shared running test server |
| Flaky tests amplified by parallelism | Fix flakiness before enabling parallel |
| File system write conflicts | Each profile writes to a distinct report file |

---

## Quick Reference

| Goal | Config / Command |
|------|-----------------|
| Happy-path gate | `pnpm test:e2e:smoke` — `@smoke and not @wip and not @manual` |
| Sanity regression | `pnpm test:e2e:sanity` — `((@smoke or @sanity) and not @wip) and not @manual` |
| Full regression | `pnpm test:e2e:regression` — `not @wip and not @manual` |
| Run a profile | `npx cucumber-js --profile <name>` |
| One feature / scenario | `pnpm test:e2e:single tests/e2e/features/auth/login.feature[:<line>]` — `single` profile, no fixed `paths` |
| Filter by tag (CLI) | `npx cucumber-js --tags "@button and not @wip and not @manual"` |
| Exclude a tag | `tags: 'not @wip and not @manual'` |
| Combine tags (AND) | `tags: '@sanity and @auth and not @manual'` |
| Combine tags (OR) | `tags: '((@smoke or @sanity) and not @wip) and not @manual'` |
| Parallel workers | `parallel: 4` in profile or `--parallel 4` CLI |
| Override base URL | `BASE_URL=https://staging.example.com pnpm test:e2e:smoke` |
