#!/usr/bin/env node
// scripts/scaffold-bdd.mjs
// Cross-platform scaffolding script for @badeball/cypress-cucumber-preprocessor + Cypress projects.
//
// Usage:
//   node scripts/scaffold-bdd.mjs           — Level 3 (default)
//   node scripts/scaffold-bdd.mjs --level 1 — Basic
//   node scripts/scaffold-bdd.mjs --level 2 — Intermediate
//   node scripts/scaffold-bdd.mjs --level 4 — Enterprise

import { mkdirSync, writeFileSync, existsSync, appendFileSync, readFileSync } from 'fs'

const args = process.argv.slice(2)
const levelArg = args.indexOf('--level')
const level = levelArg !== -1 ? Number(args[levelArg + 1]) : 3

if (![1, 2, 3, 4].includes(level)) {
  console.error('Error: --level must be 1, 2, 3, or 4')
  process.exit(1)
}

// ── Directory sets by level ───────────────────────────────────────────────

// Scaffold app-local suites only; integration packages require an identified cross-app flow.
if (existsSync('package.json')) {
  let manifest
  try {
    manifest = JSON.parse(readFileSync('package.json', 'utf8'))
    if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
      throw new Error('invalid package manifest')
    }
  } catch {
    console.error('Error: package.json must contain a valid JSON object')
    process.exit(1)
  }
  if (Object.hasOwn(manifest, 'workspaces')) {
    console.error('Error: run the scaffolder from the owning app root. Create a root tests/e2e/ workspace package separately only for a concrete multi-app flow.')
    process.exit(1)
  }
}

const legacySuite = ['test/e2e', 'e2e', 'cypress/e2e'].find((path) => existsSync(path))
if (legacySuite) {
  console.error('Error: consolidate the existing E2E suite into tests/e2e/ before scaffolding.')
  process.exit(1)
}
if (['cypress.config.ts', 'tsconfig.e2e.json'].some((path) => existsSync(path))) {
  console.error('Error: an E2E configuration already exists. Extend the existing suite instead of replacing it.')
  process.exit(1)
}

const level1Dirs = [
  'tests/e2e/features',
  'tests/e2e/step_definitions',
  'tests/e2e/support',
  'tests/e2e/reports',
]

const level2Dirs = [
  ...level1Dirs,
  'tests/e2e/features/auth',
  'tests/e2e/step_definitions/auth',
  'tests/e2e/step_definitions/shared',
  'tests/e2e/pages/auth',
]

const level3Dirs = [
  ...level2Dirs,
  'tests/e2e/features/checkout',
  'tests/e2e/step_definitions/checkout',
  'tests/e2e/pages/checkout',
  'tests/e2e/utils',
  'tests/e2e/fixtures/auth',
  'tests/e2e/fixtures/products',
]

const level4Dirs = [
  ...level3Dirs,
  'tests/e2e/features/catalog',
  'tests/e2e/features/cart',
  'tests/e2e/features/admin',
  'tests/e2e/step_definitions/catalog',
  'tests/e2e/step_definitions/cart',
  'tests/e2e/step_definitions/admin',
  'tests/e2e/pages/catalog',
  'tests/e2e/pages/cart',
  'tests/e2e/pages/admin',
  '.github/workflows',
]

const dirSets = { 1: level1Dirs, 2: level2Dirs, 3: level3Dirs, 4: level4Dirs }
const dirs = dirSets[level]

console.error(`\nScaffolding Level ${level} Cypress Cucumber BDD project...\n`)

for (const dir of dirs) {
  mkdirSync(dir, { recursive: true })
  console.error(`  created: ${dir}/`)
}

// ── cypress.config.ts ─────────────────────────────────────────────────────

const filterSpecsConfig = `\n    env: {\n      tags: 'not @manual',\n    },`

const cypressConfig = `import { defineConfig } from 'cypress'
import { addCucumberPreprocessorPlugin } from '@badeball/cypress-cucumber-preprocessor'
import createEsbuildPlugin from '@bahmutov/cypress-esbuild-preprocessor'

export default defineConfig({
  e2e: {
    baseUrl: process.env.VITE_APP_TO_TEST_URI ?? 'http://localhost:5173',
    specPattern: 'tests/e2e/features/**/*.feature',
    supportFile: 'tests/e2e/support/e2e.ts',
    viewportWidth: 1280,
    viewportHeight: 720,
    video: true,
    screenshotOnRunFailure: true,
    retries: { runMode: 0, openMode: 0 },${filterSpecsConfig}
    async setupNodeEvents(on, config) {
      await addCucumberPreprocessorPlugin(on, config)
      on('file:preprocessor', createEsbuildPlugin())
      return config
    },
  },
})
`

writeFileSync('cypress.config.ts', cypressConfig)
console.error('  created: cypress.config.ts')

// ── .cypress-cucumber-preprocessorrc.json ────────────────────────────────

const preprocessorRc = JSON.stringify(
  {
    stepDefinitions: [
      'tests/e2e/features/[filepath]/**/*.{js,ts}',
      'tests/e2e/features/[filepath].{js,ts}',
      'tests/e2e/step_definitions/**/*.{js,ts}',
    ],
    filterSpecs: true,
    omitFiltered: true,
  },
  null,
  2
)

writeFileSync('.cypress-cucumber-preprocessorrc.json', preprocessorRc + '\n')
console.error('  created: .cypress-cucumber-preprocessorrc.json')

// ── tsconfig.json ─────────────────────────────────────────────────────────

const paths =
  level >= 2
    ? `,\n    "paths": {\n      "@pages/*": ["tests/e2e/pages/*"],\n      "@utils/*": ["tests/e2e/utils/*"],\n      "@support/*": ["tests/e2e/support/*"],\n      "@fixtures/*": ["tests/e2e/fixtures/*"]\n    }`
    : ''

const tsconfig = `{
  "compilerOptions": {
    "target": "ESNext",
    "lib": ["ESNext", "DOM"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "esModuleInterop": true,
    "resolveJsonModule": true,
    "noEmit": true,
    "baseUrl": "."${paths},
    "types": ["cypress"],
    "skipLibCheck": true
  },
  "include": ["src/**/*.ts", "src/**/*.tsx", "tests/e2e/**/*.ts", "**/*.feature", "cypress.config.ts"],
  "exclude": ["node_modules", "dist", "tests/e2e/reports", "tests/e2e/videos", "tests/e2e/screenshots"]
}
`

if (!existsSync('tsconfig.json')) {
  writeFileSync('tsconfig.json', tsconfig)
}
console.error('  using: tsconfig.json')

writeFileSync('tsconfig.e2e.json', JSON.stringify({
  extends: './tsconfig.json',
  compilerOptions: { noEmit: true },
  include: ['tests/e2e/**/*.ts', 'cypress.config.ts'],
  exclude: ['node_modules', 'dist', 'tests/e2e/reports', 'tests/e2e/videos', 'tests/e2e/screenshots'],
}, null, 2) + '\n')
console.error('  created: tsconfig.e2e.json')

// ── tests/e2e/support/e2e.ts ────────────────────────────────────────────────

const e2eSupport = level >= 3
  ? `import './commands'\nimport './hooks'\n`
  : `import './commands'\n`

writeFileSync('tests/e2e/support/e2e.ts', e2eSupport)
console.error('  created: tests/e2e/support/e2e.ts')

// ── tests/e2e/support/commands.ts ───────────────────────────────────────────

writeFileSync(
  'tests/e2e/support/commands.ts',
  `Cypress.Commands.add('getByTestId', (id: string) =>
  cy.get(\`[data-testid="\${id}"]\`)
)

declare global {
  namespace Cypress {
    interface Chainable {
      getByTestId(id: string): Chainable<JQuery<HTMLElement>>
    }
  }
}
`
)
console.error('  created: tests/e2e/support/commands.ts')

// ── tests/e2e/utils/config.ts (Level 3+) ───────────────────────────────────

if (level >= 3) {
  writeFileSync(
    'tests/e2e/utils/config.ts',
    `export const config = {
  baseUrl:          Cypress.env('VITE_APP_TO_TEST_URI') ?? 'http://localhost:5173',
  environment:      Cypress.env('VITE_ENV') ?? 'dev',
  timeout:          Number(Cypress.env('TIMEOUT')) || 10000,
  testUserEmail:    Cypress.env('TEST_USER_EMAIL') ?? 'user@example.com',
  testUserPassword: Cypress.env('TEST_USER_PASSWORD') ?? 'password123',
}
`
  )
  console.error('  created: tests/e2e/utils/config.ts')

  // ── tests/e2e/support/hooks.ts ───────────────────────────────────────────
  writeFileSync(
    'tests/e2e/support/hooks.ts',
    `import { Before, After, BeforeAll, AfterAll } from '@badeball/cypress-cucumber-preprocessor'

BeforeAll(() => {
  // Global setup — no cy.* commands available here
})

Before(() => {
  cy.clearCookies()
  cy.clearLocalStorage()
})

Before({ tags: '@authenticated' }, () => {
  cy.session('auth-user', () => {
    cy.request('POST', '/api/auth/login', {
      email: Cypress.env('TEST_USER_EMAIL'),
      password: Cypress.env('TEST_USER_PASSWORD'),
    }).then((response) => {
      window.localStorage.setItem('auth_token', response.body.token)
    })
  })
})

After(() => {
  // Custom teardown — screenshots handled by screenshotOnRunFailure: true
})

AfterAll(() => {
  // Global teardown — no cy.* commands available here
})
`
  )
  console.error('  created: tests/e2e/support/hooks.ts')
}

// ── .gitignore ────────────────────────────────────────────────────────────

const gitignoreContent = [
  '# Cypress runtime output',
  'tests/e2e/videos/',
  'tests/e2e/screenshots/',
  'tests/e2e/cucumber-json/',
  '',
  '# Test reports',
  'tests/e2e/reports/',
  '',
  '# Node',
  'node_modules/',
  'dist/',
  '',
  '# Environment',
  '.env',
  '.env.local',
  'cypress.env.json',
].join('\n')

if (!existsSync('.gitignore')) {
  writeFileSync('.gitignore', gitignoreContent + '\n')
} else {
  appendFileSync('.gitignore', '\n# Cypress BDD\n' + gitignoreContent + '\n')
}
console.error('  updated: .gitignore')

// ── cucumber-html-report.js (Level 4) ────────────────────────────────────

if (level >= 4) {
  writeFileSync(
    'cucumber-html-report.js',
    `import { generate } from 'multiple-cucumber-html-reporter'

generate({
  jsonDir: 'tests/e2e/cucumber-json',
  reportPath: 'tests/e2e/reports/cucumber',
  metadata: {
    browser: { name: 'chrome', version: 'latest' },
    device: 'CI/Local',
    platform: { name: process.platform },
  },
  customData: {
    title: 'Run Info',
    data: [
      { label: 'Project', value: 'My App' },
      { label: 'Environment', value: process.env.VITE_ENV ?? 'dev' },
    ],
  },
})
`
  )
  console.error('  created: cucumber-html-report.js')

  // ── .github/workflows/cypress-cucumber.yml ─────────────────────────────
  writeFileSync(
    '.github/workflows/cypress-cucumber.yml',
    `name: Cypress Cucumber BDD Tests

on:
  push:
    branches: [main, master]
  pull_request:
    branches: [main, master]

jobs:
  smoke:
    name: Smoke Tests
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: npm
      - run: npm ci
      - run: npm run typecheck:e2e
      - run: npm run lint:e2e
      - name: Run smoke tests
        run: npm run test:e2e:smoke
      - name: Generate HTML report
        if: always()
        run: node cucumber-html-report.js
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: smoke-report
          path: |
            tests/e2e/reports/cucumber/
            tests/e2e/videos/
            tests/e2e/screenshots/
          retention-days: 14

  regression:
    name: Regression Tests
    runs-on: ubuntu-latest
    needs: smoke
    if: github.event_name == 'push'
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: npm
      - run: npm ci
      - run: npm run typecheck:e2e
      - run: npm run lint:e2e
      - name: Run regression tests
        run: npm run test:e2e:regression
      - name: Generate HTML report
        if: always()
        run: node cucumber-html-report.js
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: regression-report
          path: |
            tests/e2e/reports/cucumber/
            tests/e2e/videos/
            tests/e2e/screenshots/
          retention-days: 14
`
  )
  console.error('  created: .github/workflows/cypress-cucumber.yml')
}

// ── package.json scripts hint ─────────────────────────────────────────────

console.error('\nCypress Cucumber BDD project structure created successfully.')
console.error('\nAdd these scripts to your package.json:')
console.error('  "test:e2e":            "cypress run"')
console.error('  "test:e2e:open":       "cypress open"')
console.error('  "test:e2e:smoke":      "cypress run --env tags=\'@smoke and not @manual\'"')
console.error('  "test:e2e:sanity":     "cypress run --env tags=\'(@smoke or @sanity) and not @manual\'"')
console.error('  "test:e2e:regression": "cypress run --env tags=\'(@smoke or @sanity or @regression) and not @manual\'"')
console.error('  "test:e2e:single":     "cypress run --spec"   — then: npm run test:e2e:single -- <feature>')

if (level >= 4) {
  console.error('  "test:e2e:report":     "node cucumber-html-report.js"')
}

console.error('\nNext steps:')
console.error('  1. npm install --save-dev @badeball/cypress-cucumber-preprocessor @bahmutov/cypress-esbuild-preprocessor')
console.error('  2. npm install --save-dev cypress typescript')
console.error('  3. npx cypress install')
console.error('  4. Write your first .feature file in tests/e2e/features/')
console.error('  5. npm run test:e2e:open   — open the Cypress runner')
console.error('  6. npm run test:e2e:smoke  — run smoke tests headless')

console.error('  "typecheck:e2e": "tsc --noEmit --project tsconfig.e2e.json"')
console.error('  "lint:e2e": "eslint tests/e2e"')
console.error('Run npm run typecheck:e2e and npm run lint:e2e before scenario verification.')
console.error('Configure the project-owned ESLint rules for the E2E TypeScript files before running lint:e2e.')

console.log(JSON.stringify({ level, scope: 'app', e2eDirectory: 'tests/e2e', scripts: {
  "typecheck:e2e": "tsc --noEmit --project tsconfig.e2e.json",
  "lint:e2e": "eslint tests/e2e",
  "test:e2e": "cypress run",
  "test:e2e:smoke": "cypress run --env tags=\"@smoke and not @manual\"",
  "test:e2e:sanity": "cypress run --env tags=\"(@smoke or @sanity) and not @manual\"",
  "test:e2e:regression": "cypress run --env tags=\"(@smoke or @sanity or @regression) and not @manual\"",
  "test:e2e:single": "cypress run --spec"
} }))
