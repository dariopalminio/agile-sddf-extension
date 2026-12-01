#!/usr/bin/env node
// scripts/scaffold-bdd.mjs
// Cross-platform scaffolding script for @cucumber/cucumber + Playwright projects.
//
// Usage:
//   node scripts/scaffold-bdd.mjs           — Level 3 (default)
//   node scripts/scaffold-bdd.mjs --level 1 — Basic
//   node scripts/scaffold-bdd.mjs --level 2 — Intermediate
//   node scripts/scaffold-bdd.mjs --level 4 — Enterprise

import { mkdirSync, writeFileSync, existsSync, appendFileSync, readFileSync } from 'fs';

const args = process.argv.slice(2);
const levelArg = args.indexOf('--level');
const level = levelArg !== -1 ? Number(args[levelArg + 1]) : 3;

if (![1, 2, 3, 4].includes(level)) {
  console.error('Error: --level must be 1, 2, 3, or 4');
  process.exit(1);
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
if (['cucumber.js', 'tsconfig.e2e.json'].some((path) => existsSync(path))) {
  console.error('Error: an E2E configuration already exists. Extend the existing suite instead of replacing it.')
  process.exit(1)
}

const level1Dirs = [
  'tests/e2e/features',
  'tests/e2e/step_definitions',
  'tests/e2e/reports',
];

const level2Dirs = [
  ...level1Dirs,
  'tests/e2e/features/auth',
  'tests/e2e/step_definitions/auth',
  'tests/e2e/step_definitions/shared',
  'tests/e2e/pages/auth',
];

const level3Dirs = [
  ...level2Dirs,
  'tests/e2e/features/checkout',
  'tests/e2e/step_definitions/checkout',
  'tests/e2e/pages/checkout',
  'tests/e2e/utils',
  'tests/e2e/support',
  'tests/e2e/test-data/auth',
  'tests/e2e/test-data/fixtures',
];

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
];

const dirSets = { 1: level1Dirs, 2: level2Dirs, 3: level3Dirs, 4: level4Dirs };
const dirs = dirSets[level];

console.error(`\nScaffolding Level ${level} BDD project...\n`);

for (const dir of dirs) {
  mkdirSync(dir, { recursive: true });
  console.error(`  created: ${dir}/`);
}

// ── cucumber.js ───────────────────────────────────────────────────────────

const requirePaths =
  level >= 3
    ? `['tests/e2e/support/hooks.ts', 'tests/e2e/step_definitions/**/*.ts']`
    : `['tests/e2e/step_definitions/**/*.ts']`;

const profiles =
  level >= 4
    ? `
const common = {
  require: ${requirePaths},
  requireModule: ['ts-node/register'],
  publishQuiet: true,
  tags: 'not @wip and not @manual',
};

module.exports = {
  default: {
    ...common,
    paths: ['tests/e2e/features/**/*.feature'],
    format: ['progress', 'html:tests/e2e/reports/cucumber-report.html', 'json:tests/e2e/reports/cucumber-report.json'],
  },
  smoke: {
    ...common,
    paths: ['tests/e2e/features/**/*.feature'],
    tags: '@smoke and not @wip and not @manual',
    format: ['progress', 'html:tests/e2e/reports/smoke-report.html'],
  },
  sanity: {
    ...common,
    paths: ['tests/e2e/features/**/*.feature'],
    tags: '(@smoke or @sanity) and not @wip and not @manual',
    format: ['progress', 'html:tests/e2e/reports/sanity-report.html'],
  },
  regression: {
    ...common,
    paths: ['tests/e2e/features/**/*.feature'],
    tags: '(@smoke or @sanity or @regression) and not @wip and not @manual',
    format: ['progress', 'html:tests/e2e/reports/regression-report.html'],
  },
  ci: {
    ...common,
    paths: ['tests/e2e/features/**/*.feature'],
    tags: 'not @wip and not @manual',
    format: ['progress', 'html:tests/e2e/reports/cucumber-report.html', 'json:tests/e2e/reports/cucumber-report.json', 'junit:tests/e2e/reports/junit-report.xml'],
  },
  // One feature from the CLI, run alone: npm run test:e2e:single -- <feature>[:<line>]
  single: {
    ...common,
    paths: [],
    format: ['progress'],
  },
};
`
    : `
module.exports = {
  default: {
    require: ${requirePaths},
    requireModule: ['ts-node/register'],
    publishQuiet: true,
    paths: ['tests/e2e/features/**/*.feature'],
    tags: 'not @wip and not @manual',
    format: ['progress', 'html:tests/e2e/reports/cucumber-report.html'],
  },
  // One feature from the CLI, run alone: npm run test:e2e:single -- <feature>[:<line>]
  single: {
    require: ${requirePaths},
    requireModule: ['ts-node/register'],
    publishQuiet: true,
    paths: [],
    tags: 'not @wip and not @manual',
    format: ['progress'],
  },
};
`;

writeFileSync('cucumber.js', profiles.trimStart());
console.error('  created: cucumber.js');

// ── tsconfig.json ─────────────────────────────────────────────────────────

const paths =
  level >= 2
    ? `,\n    "paths": {\n      "@pages/*": ["tests/e2e/pages/*"],\n      "@utils/*": ["tests/e2e/utils/*"],\n      "@support/*": ["tests/e2e/support/*"]\n    }`
    : '';

const tsconfig = `{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "strict": true,
    "esModuleInterop": true,
    "resolveJsonModule": true,
    "outDir": "dist",
    "rootDir": ".",
    "baseUrl": "."${paths},
    "skipLibCheck": true
  },
  "include": ["**/*.ts"],
  "exclude": ["node_modules", "dist", "tests/e2e/reports"]
}
`;

if (!existsSync('tsconfig.json')) {
  writeFileSync('tsconfig.json', tsconfig);
}
console.error('  using: tsconfig.json');

writeFileSync('tsconfig.e2e.json', JSON.stringify({
  extends: './tsconfig.json',
  compilerOptions: { noEmit: true },
  include: ['tests/e2e/**/*.ts'],
  exclude: ['node_modules', 'dist', 'tests/e2e/reports', 'tests/e2e/videos', 'tests/e2e/screenshots'],
}, null, 2) + '\n')
console.error('  created: tsconfig.e2e.json')

// ── tests/e2e/support/world.ts (Level 3+) ──────────────────────────────────────

if (level >= 3) {
  writeFileSync(
    'tests/e2e/support/world.ts',
    `import { setWorldConstructor, World, IWorldOptions } from '@cucumber/cucumber';
import { Browser, BrowserContext, Page } from '@playwright/test';

export interface CustomWorld extends World {
  browser: Browser;
  context: BrowserContext;
  page: Page;
  authToken?: string;
}

export class PlaywrightWorld extends World implements CustomWorld {
  browser!: Browser;
  context!: BrowserContext;
  page!: Page;
  authToken?: string;

  constructor(options: IWorldOptions) {
    super(options);
  }
}

setWorldConstructor(PlaywrightWorld);
`
  );
  console.error('  created: tests/e2e/support/world.ts');

  // ── tests/e2e/utils/config.ts ──────────────────────────────────────────────────
  writeFileSync(
    'tests/e2e/utils/config.ts',
    `export const config = {
  baseUrl:  process.env.BASE_URL  || 'http://localhost:3000',
  headless: process.env.HEADLESS  !== 'false',
  slowMo:   Number(process.env.SLOWMO) || 0,
  timeout:  Number(process.env.TIMEOUT) || 30000,
};
`
  );
  console.error('  created: tests/e2e/utils/config.ts');

  // ── tests/e2e/support/hooks.ts ─────────────────────────────────────────────────
  writeFileSync(
    'tests/e2e/support/hooks.ts',
    `import { Before, After, BeforeAll, AfterAll, Status } from '@cucumber/cucumber';
import { chromium } from '@playwright/test';
import { PlaywrightWorld } from './world';
import { config } from '../utils/config';

BeforeAll(async function () {
  // Global setup — no World instance available here
});

Before(async function (this: PlaywrightWorld) {
  this.browser = await chromium.launch({ headless: config.headless, slowMo: config.slowMo });
  this.context = await this.browser.newContext({ baseURL: config.baseUrl, viewport: { width: 1280, height: 720 } });
  this.page    = await this.context.newPage();
  this.page.setDefaultTimeout(config.timeout);
});

function authenticationSetupRequired(): never {
  throw new Error(
    '[hooks.ts] @authenticated is intentionally unconfigured. ' +
      'Create a project-owned authentication setup before using this tag. ' +
      'If the project reuses Playwright storage state, pass a verified and gitignored ' +
      'state file to browser.newContext({ storageState: authFile }) when creating the context. ' +
      'Do not call context.storageState({ path }) to load state: that method writes the current state.'
  );
}

Before({ tags: '@authenticated' }, async function () {
  authenticationSetupRequired();
});

After(async function (this: PlaywrightWorld, scenario) {
  try {
    if (scenario.result?.status === Status.FAILED) {
      const screenshot = await this.page.screenshot({ fullPage: true });
      this.attach(screenshot, 'image/png');
    }
  } finally {
    await this.page?.close();
    await this.context?.close();
    await this.browser?.close();
  }
});

AfterAll(async function () {
  // Global teardown — no World instance available here
});
`
  );
  console.error('  created: tests/e2e/support/hooks.ts');
}

// ── .gitignore ────────────────────────────────────────────────────────────

const gitignoreContent = [
  '# Reports',
  'tests/e2e/reports/',
  '',
  '# Auth state',
  'tests/e2e/test-data/auth/*.auth.json',
  '',
  '# Node',
  'node_modules/',
  'dist/',
  '',
  '# Environment',
  '.env',
  '.env.local',
].join('\n');

if (!existsSync('.gitignore')) {
  writeFileSync('.gitignore', gitignoreContent + '\n');
} else {
  appendFileSync('.gitignore', '\n# Cucumber BDD\n' + gitignoreContent + '\n');
}
console.error('  updated: .gitignore');

// ── CI workflow (Level 4) ─────────────────────────────────────────────────

if (level >= 4) {
  writeFileSync(
    '.github/workflows/cucumber.yml',
    `name: Cucumber BDD Tests

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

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
      - run: npx playwright install --with-deps chromium
      - run: npx cucumber-js --profile smoke
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: smoke-report
          path: tests/e2e/reports/

  regression:
    name: Regression Tests
    runs-on: ubuntu-latest
    needs: smoke
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: npm
      - run: npm ci
      - run: npm run typecheck:e2e
      - run: npm run lint:e2e
      - run: npx playwright install --with-deps chromium
      - run: npx cucumber-js --profile regression
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: regression-report
          path: tests/e2e/reports/
`
  );
  console.error('  created: .github/workflows/cucumber.yml');
}

// ── package.json scripts hint ─────────────────────────────────────────────

console.error('\nBDD project structure created successfully.');
console.error('\nAdd these scripts to your package.json:');

if (level >= 4) {
  console.error('  "test":            "npx cucumber-js"');
  console.error('  "test:smoke":      "npx cucumber-js --profile smoke"');
  console.error('  "test:regression": "npx cucumber-js --profile regression"');
  console.error('  "test:ci":         "npx cucumber-js --profile ci"');
} else {
  console.error('  "test": "npx cucumber-js"');
}

console.error('\nNext steps:');
console.error('  1. npm install @cucumber/cucumber @playwright/test ts-node typescript');
console.error('  2. npx playwright install chromium');
console.error('  3. Write your first .feature file in tests/e2e/features/');
console.error('  4. npx cucumber-js --dry-run   — verify step definitions load');
console.error('  5. npx cucumber-js             — run all tests');
console.error('  6. npm run test:e2e:single -- tests/e2e/features/<feature>.feature[:<line>]   — run one feature or scenario');

console.error('  "typecheck:e2e": "tsc --noEmit --project tsconfig.e2e.json"')
console.error('  "lint:e2e": "eslint tests/e2e"')
console.error('Run npm run typecheck:e2e and npm run lint:e2e before scenario verification.')
console.error('Configure the project-owned ESLint rules for the E2E TypeScript files before running lint:e2e.')

const suggestedScripts = {
  "typecheck:e2e": "tsc --noEmit --project tsconfig.e2e.json",
  "lint:e2e": "eslint tests/e2e",
  "test:e2e": "cucumber-js",
  "test:e2e:smoke": "cucumber-js --profile smoke",
  "test:e2e:sanity": "cucumber-js --profile sanity",
  "test:e2e:regression": "cucumber-js --profile regression",
  "test:e2e:ci": "cucumber-js --profile ci",
  "test:e2e:single": "cucumber-js --profile single"
}
if (level < 4) {
  suggestedScripts['test:e2e:smoke'] = 'cucumber-js --tags "@smoke and not @manual"'
  suggestedScripts['test:e2e:sanity'] = 'cucumber-js --tags "(@smoke or @sanity) and not @manual"'
  suggestedScripts['test:e2e:regression'] = 'cucumber-js --tags "(@smoke or @sanity or @regression) and not @manual"'
  delete suggestedScripts['test:e2e:ci']
}
console.log(JSON.stringify({ level, scope: 'app', e2eDirectory: 'tests/e2e', scripts: suggestedScripts }))
