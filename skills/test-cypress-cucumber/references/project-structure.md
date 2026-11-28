# Project Structure

## Contents

- [Suite ownership](#suite-ownership)
- [Level 1 — Basic (1–5 feature files, single developer)](#level-1--basic-15-feature-files-single-developer)
- [Level 2 — Intermediate (5–15 feature files, Page Objects added)](#level-2--intermediate-515-feature-files-page-objects-added)
- [Level 3 — Advanced (15+ feature files, hooks + config + fixtures)](#level-3--advanced-15-feature-files-hooks--config--fixtures)
- [Level 4 — Enterprise (50+ feature files, multi-team, CI/CD)](#level-4--enterprise-50-feature-files-multi-team-cicd)
- [Folder Purpose Reference](#folder-purpose-reference)
- [cypress.config.ts Root-Level Settings](#cypressconfigts-root-level-settings)
- [.gitignore](#gitignore)
- [tsconfig.json Path Aliases](#tsconfigjson-path-aliases)
- [Decision Guide](#decision-guide)

## Suite ownership

Maintain one E2E suite per app at `<app>/tests/e2e/`. All complexity levels, capabilities, and
run levels extend that same suite. Consolidate legacy layouts instead of adding another tree.
Run `scripts/scaffold-bdd.mjs` from the owning app root; the app's `cypress.config.ts` stays beside
its `package.json`, with discovery and support paths pointing into `tests/e2e/`.
The scaffolder preserves existing app TypeScript settings and stops if runner configuration or
legacy E2E trees already exist; update that existing suite instead. Script suggestions are JSON
on stdout, while progress messages go to stderr.

Create repository-root `tests/e2e/` as a dedicated workspace package only when a concrete flow
requires multiple apps. Multiple apps or an Enterprise complexity level alone do not justify it.
Register `tests/e2e` alongside existing workspace entries, preserving those entries. Keep
`tests/e2e/package.json`, `cypress.config.ts`, and the integration suite's own static-check configuration
inside that package. Use package-local `features/`, `step_definitions/`, `support/`, and `pages/`
paths there, rather than adding a nested `tests/e2e/` directory. Keep app-local flows in each app.
The app scaffolder does not create this integration package; adapt the templates to these local
paths when the cross-app flow requires it.

For example, an order placed in storefront and approved in admin justifies this layout:

```text
apps/storefront/tests/e2e/
apps/admin/tests/e2e/
tests/e2e/package.json
tests/e2e/cypress.config.ts
tests/e2e/features/
tests/e2e/step_definitions/
tests/e2e/support/
```

From the repository root, verify that package with `npm --workspace tests/e2e run typecheck:e2e`
and `npm --workspace tests/e2e run lint:e2e`, then its `test:e2e:smoke` command. App suites run
`npm run typecheck:e2e` and `npm run lint:e2e` from their app root. All automated entry points
exclude `@manual`. If features already have a central source such as `specs/features/`, configure
discovery to use it rather than duplicating `.feature` files in test directories.

The layouts below are relative to an app root. Runner defaults do not change this convention.

## Level 1 — Basic (1–5 feature files, single developer)

```
my-project/
├── cypress.config.ts
├── tsconfig.json
├── package.json
├── .gitignore
│
└── tests/
      └── e2e/
          ├── features/                 ← .feature files (Gherkin / Cucumber)
          │   └── login.feature
          │
          ├── step_definitions/          ← Feature step definitions
          │   └── login.steps.ts
          │
          ├── support/
          │   ├── e2e.ts                 ← Cypress support entry point
          │   └── commands.ts            ← Custom Cypress commands
          │
          └── reports/                   ← gitignored, generated at runtime
```

Best for: prototypes, single feature, learning BDD.

---

## Level 2 — Intermediate (5–15 feature files, Page Objects added)

```
my-project/
├── cypress.config.ts
├── tsconfig.json
├── package.json
├── .gitignore
└── tests/
      └── e2e/
          ├── features/
          │   ├── auth/
          │   │   ├── login.feature
          │   │   └── register.feature
          │   └── checkout/
          │       └── checkout.feature
          │
          ├── step_definitions/
          │   ├── auth/
          │   │   ├── login.steps.ts
          │   │   └── register.steps.ts
          │   ├── checkout/
          │   │   └── checkout.steps.ts
          │   └── shared/
          │       └── common.steps.ts    ← reusable steps (navigation, assertions)
          │
          ├── pages/                     ← Page Objects (see cypress-automation)
          │   ├── auth/
          │   │   ├── LoginPage.ts
          │   │   └── RegisterPage.ts
          │   └── checkout/
          │       └── CheckoutPage.ts
          │
          ├── support/
          │   ├── e2e.ts
          │   └── commands.ts
          │
          └── reports/
```

---

## Level 3 — Advanced (15+ feature files, hooks + config + fixtures)

```
my-project/
├── cypress.config.ts
├── tsconfig.json
├── package.json
├── .gitignore
├── .env.dev
├── .env.qa
├── .env.prod
└── tests/
      └── e2e/
          ├── features/
          │   ├── auth/
          │   ├── catalog/
          │   ├── cart/
          │   └── checkout/
          │
          ├── step_definitions/
          │   ├── auth/
          │   ├── catalog/
          │   ├── cart/
          │   ├── checkout/
          │   └── shared/
          │
          ├── pages/                     ← Page Objects
          │   ├── auth/
          │   ├── catalog/
          │   ├── cart/
          │   └── checkout/
          │
          ├── support/
          │   ├── e2e.ts
          │   ├── commands.ts
          │   └── hooks.ts               ← Before/After hooks (@badeball)
          │
          ├── utils/
          │   ├── config.ts              ← Environment variables via Cypress.env()
          │   └── data-helpers.ts        ← Test data factories
          │
          ├── fixtures/
          │   ├── auth/
          │   │   └── users.json
          │   └── products.json
          │
          └── reports/
```

---

## Level 4 — Enterprise (50+ feature files, multi-team, CI/CD)

```
my-project/
├── cypress.config.ts          ← specPattern + filterSpecs + omitFiltered
├── tsconfig.json
├── package.json
├── .gitignore
├── cucumber-html-report.js    ← multiple-cucumber-html-reporter script
├── .env.dev
├── .env.qa
├── .env.prod
└── tests/
    └── e2e/
        ├── features/
        │   ├── auth/
        │   ├── catalog/
        │   ├── cart/
        │   ├── checkout/
        │   └── admin/
        │
        ├── step_definitions/          ← Mirrors features/ structure
        │   ├── auth/
        │   ├── catalog/
        │   ├── cart/
        │   ├── checkout/
        │   ├── admin/
        │   └── shared/
        │
        ├── pages/                     ← Page Objects (see cypress-automation)
        │   ├── auth/
        │   ├── catalog/
        │   ├── cart/
        │   ├── checkout/
        │   └── admin/
        │
        ├── support/
        │   ├── e2e.ts
        │   ├── commands.ts
        │   └── hooks.ts
        │
        ├── utils/
        │   ├── config.ts
        │   ├── data-helpers.ts
        │   └── api-client.ts          ← Direct API calls for test setup
        │
        ├── fixtures/
        │   ├── auth/
        │   ├── users/
        │   └── products/
        │
        ├── cucumber-json/             ← gitignored, generated at runtime
        │
        └── reports/                   ← gitignored, generated at runtime
            └── cucumber/

.github/
└── workflows/
    └── cypress-cucumber.yml       ← CI pipeline
```

---

## Folder Purpose Reference

| Folder | Contents | Notes |
|--------|----------|-------|
| `tests/e2e/features/` | `.feature` files (Gherkin) | Group by domain |
| `tests/e2e/step_definitions/` | TypeScript step files | Mirror `tests/e2e/features/` structure |
| `tests/e2e/pages/` | Page Object classes | See `cypress-automation` skill |
| `tests/e2e/support/` | `e2e.ts`, `commands.ts`, `hooks.ts` | Cypress support entry point + lifecycle hooks |
| `tests/e2e/utils/` | Config, helpers | Read from `Cypress.env()`, no `cy.*` in config |
| `tests/e2e/fixtures/` | Static JSON test data | Loaded with `cy.fixture()` |
| `tests/e2e/cucumber-json/` | JSON output from preprocessor | Must be gitignored |
| `tests/e2e/reports/` | Generated HTML/JSON reports | Must be gitignored |

---

## cypress.config.ts Root-Level Settings

```typescript
export default defineConfig({
  e2e: {
    env: { tags: 'not @manual' },
    specPattern: 'tests/e2e/features/**/*.feature',
    supportFile: 'tests/e2e/support/e2e.ts',
    // ...
  },
})
```

---

## .gitignore

```
# Cypress runtime output
e2e/cucumber-json/
e2e/reports/
tests/e2e/videos/
tests/e2e/screenshots/

# Node
node_modules/
dist/

# Environment
.env
.env.local
cypress.env.json
```

---

## tsconfig.json Path Aliases

```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@pages/*":    ["tests/e2e/pages/*"],
      "@utils/*":    ["tests/e2e/utils/*"],
      "@support/*":  ["tests/e2e/support/*"],
      "@fixtures/*": ["tests/e2e/fixtures/*"]
    }
  }
}
```

Import cleanly in step definitions:
```typescript
import { LoginPage } from '@pages/auth/LoginPage';
import { config }    from '@utils/config';
```

---

## Decision Guide

```
1–5 feature files, learning BDD?
  → Level 1: flat structure

5–15 features, need Page Objects?
  → Level 2: feature subfolders + e2e/pages/

15+ features, multiple developers?
  → Level 3: add e2e/support/hooks.ts + e2e/utils/ + e2e/fixtures/

50+ features, multiple teams, CI/CD pipelines?
  → Level 4: full enterprise with reporting + CI workflow
```
