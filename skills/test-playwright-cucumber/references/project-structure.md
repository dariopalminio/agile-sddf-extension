# Project Structure

## Suite ownership

Maintain one E2E suite per app at `<app>/tests/e2e/`. All complexity levels, capabilities, and
run levels extend that same suite. Consolidate legacy layouts instead of adding another tree.
Run `scripts/scaffold-bdd.mjs` from the owning app root; the app's `cucumber.js` stays beside
its `package.json`, with discovery and support paths pointing into `tests/e2e/`.
The scaffolder preserves existing app TypeScript settings and stops if runner configuration or
legacy E2E trees already exist; update that existing suite instead. Script suggestions are JSON
on stdout, while progress messages go to stderr.

Create repository-root `tests/e2e/` as a dedicated workspace package only when a concrete flow
requires multiple apps. Multiple apps or an Enterprise complexity level alone do not justify it.
Register `tests/e2e` alongside existing workspace entries, preserving those entries. Keep
`tests/e2e/package.json`, `cucumber.js`, and the integration suite's own static-check configuration
inside that package. Use package-local `features/`, `step_definitions/`, `support/`, and `pages/`
paths there, rather than adding a nested `tests/e2e/` directory. Keep app-local flows in each app.
The app scaffolder does not create this integration package; adapt the templates to these local
paths when the cross-app flow requires it.

For example, an order placed in storefront and approved in admin justifies this layout:

```text
apps/storefront/tests/e2e/
apps/admin/tests/e2e/
tests/e2e/package.json
tests/e2e/cucumber.js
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
├── cucumber.js
├── tsconfig.json
├── package.json
├── .gitignore
│
└──tests/
      └──e2e/
          ├── features/
          │   └── login.feature
          │
          ├── step_definitions/
          │   └── login.steps.ts
          │
          └── reports/                   ← gitignored, generated at runtime
              └── cucumber-report.html
```

Best for: prototypes, single feature, learning BDD.

---

## Level 2 — Intermediate (5–15 feature files, Page Objects added)

```
my-project/
├── cucumber.js
├── tsconfig.json
├── package.json
├── .gitignore
│
└──tests/
      └──e2e/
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
          ├── pages/                     ← Page Objects (see playwright-automation-expert)
          │   ├── auth/
          │   │   ├── LoginPage.ts
          │   │   └── RegisterPage.ts
          │   └── checkout/
          │       └── CheckoutPage.ts
          │
          └── reports/
```

---

## Level 3 — Advanced (15+ feature files, World + hooks + config)

```
my-project/
├── cucumber.js
├── tsconfig.json
├── package.json
├── .gitignore
│
└──tests/
      └──e2e/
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
          │   ├── world.ts               ← Custom World (browser/context/page)
          │   └── hooks.ts               ← Before/After browser lifecycle
          │
          ├── utils/
          │   ├── config.ts              ← Environment variables
          │   └── data-helpers.ts        ← Test data factories
          │
          ├── test-data/
          │   ├── auth/                  ← *.auth.json files (gitignored)
          │   └── fixtures/              ← Static JSON test data
          │
          └── reports/
```

---

## Level 4 — Enterprise (50+ feature files, multi-team, CI/CD)

```
my-project/
├── cucumber.js                ← Multi-profile config
├── tsconfig.json
├── package.json
├── .gitignore
│
└──tests/
      └──e2e/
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
          ├── pages/                     ← Page Objects (see playwright-automation-expert)
          │   ├── auth/
          │   ├── catalog/
          │   ├── cart/
          │   ├── checkout/
          │   └── admin/
          │
          ├── support/
          │   ├── world.ts
          │   └── hooks.ts
          │
          ├── utils/
          │   ├── config.ts
          │   ├── data-helpers.ts
          │   └── api-client.ts          ← Direct API calls for test setup
          │
          ├── test-data/
          │   ├── auth/                  ← gitignored *.auth.json
          │   ├── users/
          │   └── products/
          │
          └── reports/                   ← gitignored
              ├── cucumber-report.html
              ├── cucumber-report.json
              └── junit-report.xml

.github/
└── workflows/
    └── cucumber.yml               ← CI pipeline
```

---

## Folder Purpose Reference

| Folder | Contents | Notes |
|--------|----------|-------|
| `tests/e2e/features/` | `.feature` files (Gherkin) | Group by domain |
| `tests/e2e/step_definitions/` | TypeScript step files | Mirror `tests/e2e/features/` structure |
| `tests/e2e/pages/` | Page Object classes | See `playwright-automation-expert` |
| `tests/e2e/support/` | `world.ts`, `hooks.ts` | Browser lifecycle management |
| `tests/e2e/utils/` | Config, helpers | No Playwright `page` in config/helpers |
| `tests/e2e/test-data/auth/` | `*.auth.json` storage state | Must be gitignored |
| `tests/e2e/reports/` | Generated HTML/JSON/XML | Must be gitignored |

---

## .gitignore

```
# Reports
tests/e2e/reports/

# Auth state
tests/e2e/test-data/auth/*.auth.json

# Node
node_modules/
dist/

# Environment
.env
.env.local
```

---

## tsconfig.json Path Aliases

```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@pages/*":   ["tests/e2e/pages/*"],
      "@utils/*":   ["tests/e2e/utils/*"],
      "@support/*": ["tests/e2e/support/*"]
    }
  }
}
```

Import cleanly in step definitions:
```typescript
import { LoginPage }       from '@pages/auth/LoginPage';
import { config }          from '@utils/config';
import { PlaywrightWorld } from '@support/world';
```

---

