# Cucumber.js Monorepo Example

The storefront package already has a `test:e2e` script that runs `cucumber-js --profile living-spec`
from `apps/storefront/`. The package owns order management and uses ESM support files. Its single
E2E suite lives in `apps/storefront/tests/e2e/`; all run levels use that suite. A flow confined to
this app does not require a repository-root `tests/e2e/` workspace package.

## Feature and automation

Save the feature at `specs/features/shopping/manage-orders/cancel-order.feature`.

```gherkin
@shopping @manage-orders
Feature: Order cancellation

  @smoke
  Scenario: Cancel a pending order
    Given the shopper has a pending order
    When the shopper cancels the order
    Then the order status is Canceled

  @manual @regression
  Scenario: Review the printed cancellation receipt
    Given the shopper has canceled an order
    When the tester reviews the printed cancellation receipt
    Then the cancellation details are legible and complete
```

Look for matching bindings in `apps/storefront/tests/e2e/steps/`. Add any missing bindings there
and reuse the order details Page Object in `apps/storefront/tests/e2e/pages/` for cancellation
and status lookup. Assert the status in the `Then` step. If automation is split between legacy
directories and `tests/e2e/`, consolidate it into this single suite and update its loaders and
commands. Keep `.feature` files only in repository-root `specs/features/`.

## Manual scenarios

Use `@manual` for scenarios that will not be automated. They stay beside automated scenarios
in the same `.feature` file as documentation and a tester checklist, without requiring step
bindings. In a mixed feature, tag only the manual scenario or outline; a feature-level tag would
also exclude the automated scenarios through inheritance.

The `not @manual` filter is what isolates these scenarios from automated runs and CI/CD.
Combine it with existing filters using `and`, parenthesizing any `or` group. Apply it to every
automated entry point, including existing default or CI profiles, in app and multi-app suites.

Optionally add a tagged hook to the suite's loaded support code, for example
`apps/storefront/tests/e2e/support/manual.mjs`:

```javascript
import { Before } from '@cucumber/cucumber'

Before({ tags: '@manual' }, function () {
  return 'pending'
})
```

This hook records a pending result if a manual scenario is selected; it does not replace tag
exclusion. Cucumber.js enables strict mode by default, which fails pending results, and manual
steps without bindings can still be undefined if selected. Keep strict checks for automated
scenarios and use filtering to protect CI rather than relaxing failure checks. Manual scenarios
excluded from a run are not automated passes. [Cucumber.js hooks](https://github.com/cucumber/cucumber-js/blob/main/docs/support_files/hooks.md)
and [configuration options](https://github.com/cucumber/cucumber-js/blob/main/docs/configuration.md#options).

## Feature and support code discovery

In `apps/storefront/cucumber.json`, keep discovery settings in the existing `living-spec`
profile and define the run-level filters alongside it.

```json
{
  "living-spec": {
    "paths": ["../../specs/features/shopping/manage-orders/**/*.feature"],
    "import": ["tests/e2e/support/**/*.mjs", "tests/e2e/steps/**/*.mjs"],
    "tags": "not @manual"
  },
  "smoke": { "tags": "@smoke and not @manual" },
  "sanity": { "tags": "(@smoke or @sanity) and not @manual" },
  "regression": { "tags": "(@smoke or @sanity or @regression) and not @manual" }
}
```

The feature glob reaches the repository root from `apps/storefront/` and selects only the
capability this package owns. The import globs load its World, hooks, and step bindings.
Use the actual runner directory and the project's existing module format, file extensions,
and loaders when adapting the example.

## Verification

Add the static-check and run-level scripts alongside `test:e2e` in
`apps/storefront/package.json`. Each run-level script combines the base discovery profile with
one run-level profile. [Cucumber.js profiles](https://github.com/cucumber/cucumber-js/blob/main/docs/profiles.md)

The static-check examples assume the project already uses TypeScript with an E2E configuration
at `tsconfig.cucumber.json` and ESLint. Use the project's actual tools and configuration paths.
The type-check configuration must cover the suite's steps, hooks, World, and Page Objects,
enabling JavaScript checking when those files use JavaScript.

```json
{
  "scripts": {
    "typecheck:e2e": "tsc --noEmit --project tsconfig.cucumber.json",
    "lint:e2e": "eslint tests/e2e",
    "test:e2e": "cucumber-js --profile living-spec",
    "test:e2e:smoke": "npm run test:e2e -- --profile smoke",
    "test:e2e:sanity": "npm run test:e2e -- --profile sanity",
    "test:e2e:regression": "npm run test:e2e -- --profile regression"
  }
}
```

From `apps/storefront/`, run type checking and linting before discovery and scenario execution.
Resolve failures and report unavailable tooling or configuration as blockers. Then run the
command for the scope you need.

```sh
npm run typecheck:e2e
npm run lint:e2e
npm run test:e2e:smoke
npm run test:e2e:sanity
npm run test:e2e:regression
```

Append `-- --dry-run` to each command to check its scenario selection. All three include the
`Cancel a pending order` smoke scenario and exclude the manual receipt scenario, including
the regression command. The base `test:e2e` command also excludes it. Verify that the manual
scenario's unbound steps do not appear as undefined in these automated runs.

To check discovery and bindings for just the affected scenario, filter by its name.

```sh
npm run test:e2e -- --dry-run --name "^Cancel a pending order$"
```

Expect one scenario with three skipped steps. If the output lists zero scenarios, check the
working directory, profile paths, and scenario filters. For an undefined step, check that the
profile loads the step file and that its expression matches the Gherkin. For an ambiguous step,
inspect all matching expressions and resolve the overlap while preserving existing bindings.

Once discovery and binding checks pass, run the same scenario against the test app.

```sh
npm run test:e2e -- --name "^Cancel a pending order$"
```

Report the actual execution result. If the test app is unavailable, report the discovery and binding
results and the execution blocker. [Cucumber.js configuration](https://github.com/cucumber/cucumber-js/blob/main/docs/configuration.md) · [Dry-run behavior](https://github.com/cucumber/cucumber-js/blob/main/docs/dry_run.md)

## Single-feature runs (selective execution)

During ATDD, implementation, and debugging, run one `.feature` file without adding selection
tags such as `@HU-123` to it. Add a standalone `single` profile to `apps/storefront/cucumber.json`,
beside `living-spec` and the run-level profiles:

```json
{
  "single": {
    "paths": [],
    "import": ["tests/e2e/support/**/*.mjs", "tests/e2e/steps/**/*.mjs"],
    "tags": "not @manual",
    "format": ["progress"]
  }
}
```

It loads the same support files as `living-spec` and leaves `paths` empty, so the feature comes
only from the command line. Keep the suite's existing filters in `tags`, for example
`"not @wip and not @manual"`. The `progress` formatter is optional. Never combine this profile
with `living-spec`: Cucumber.js appends command-line paths to profile `paths` and joins merged
tag expressions with `and`, so the run would include that profile's whole capability glob. In a
JavaScript config such as `cucumber.cjs`, share the loader settings instead of repeating them:

```javascript
const common = { import: ['tests/e2e/support/**/*.mjs', 'tests/e2e/steps/**/*.mjs'] }

module.exports = {
  'living-spec': { ...common, paths: ['../../specs/features/shopping/manage-orders/**/*.feature'], tags: 'not @manual' },
  single: { ...common, paths: [], tags: 'not @manual' },
  // smoke, sanity and regression profiles as in cucumber.json
}
```

Add the script to `apps/storefront/package.json` without routing it through `test:e2e`, which
selects `living-spec`. Keep any environment or loader setup the base script uses, such as
`cross-env TS_NODE_PROJECT=tsconfig.cucumber.json` for a TypeScript suite.

```json
{
  "scripts": {
    "test:e2e:single": "cucumber-js --profile single"
  }
}
```

Pass the feature path, resolved from `apps/storefront/`. Append the line of a `Scenario:`, or of
an `Examples` row, to run only that scenario; line 5 is `Cancel a pending order` above.

```sh
npm run test:e2e:single -- ../../specs/features/shopping/manage-orders/cancel-order.feature
npm run test:e2e:single -- ../../specs/features/shopping/manage-orders/cancel-order.feature:5
npm run test:e2e:single -- ../../specs/features/shopping/manage-orders/cancel-order.feature --dry-run
```

Scripts run from the package directory, so the path stays relative to `apps/storefront/` when
called from the repository root, such as `npm --workspace apps/storefront run test:e2e:single -- <path>`
or `pnpm --filter <package-name> run test:e2e:single <path>`. Always pass a path: without one,
Cucumber.js falls back to the app's `features/` directory, which holds no living spec. If the
suite reads the app URL from an environment variable such as `BASE_URL`, set it for the run to
target an app served elsewhere. The dry run checks the feature's bindings as in
[Verification](#verification), and the manual receipt scenario stays excluded.

## Multi-app integration when required

A shopper placing an order in storefront and an operator approving that order in admin is a
concrete multi-app flow. When such a flow needs coverage, create a dedicated workspace package
at repository-root `tests/e2e/`. Keep each app's existing `tests/e2e/` suite for app-local flows.
The presence of multiple apps without a cross-app flow does not justify this package.

```text
specs/features/shopping/approve-orders/approve-order.feature
apps/storefront/tests/e2e/
apps/admin/tests/e2e/
tests/e2e/
  package.json
  cucumber.json
  steps/
  support/
  pages/
```

Register `tests/e2e` alongside the existing workspace entries using the repository's package
manager. For npm workspaces, preserve the existing entries in root `package.json`, for example:

```json
{
  "workspaces": ["apps/*", "tests/e2e"]
}
```

Give `tests/e2e/package.json` its own scripts using the existing Cucumber setup:

```json
{
  "name": "@workspace/e2e",
  "private": true,
  "scripts": {
    "typecheck:e2e": "tsc --noEmit --project tsconfig.cucumber.json",
    "lint:e2e": "eslint steps support pages",
    "test:e2e": "cucumber-js --profile living-spec",
    "test:e2e:smoke": "npm run test:e2e -- --profile smoke",
    "test:e2e:sanity": "npm run test:e2e -- --profile sanity",
    "test:e2e:regression": "npm run test:e2e -- --profile regression"
  }
}
```

Here `tsconfig.cucumber.json` belongs to `tests/e2e/` and covers this package's automation.
Adapt the static-check entries to its existing tooling, as in the app-local example.

When the runner starts in `tests/e2e/`, its `cucumber.json` resolves features back to the same
central source and loads only this package's automation:

```json
{
  "living-spec": {
    "paths": ["../../specs/features/shopping/approve-orders/**/*.feature"],
    "import": ["support/**/*.mjs", "steps/**/*.mjs"],
    "tags": "not @manual"
  },
  "smoke": { "tags": "@smoke and not @manual" },
  "sanity": { "tags": "(@smoke or @sanity) and not @manual" },
  "regression": { "tags": "(@smoke or @sanity or @regression) and not @manual" }
}
```

Keep the multi-app `.feature` in `specs/features/` and scope this profile to the cross-app flow.
Do not copy feature files or whole app suites into the workspace package. From the repository
root, run static checks, verify discovery and bindings, then run the same flow when both test
apps are available:

```sh
npm --workspace tests/e2e run typecheck:e2e
npm --workspace tests/e2e run lint:e2e
npm --workspace tests/e2e run test:e2e:smoke -- --dry-run
npm --workspace tests/e2e run test:e2e:smoke
```

Apply the same cumulative run-level filters, dry-run checks, and `single` profile and script used
for app-local suites; feature paths passed to `test:e2e:single` resolve from `tests/e2e/`.
