// cucumber.js — profile configuration for @cucumber/cucumber
// Usage:
//   npx cucumber-js                          (default profile)
//   npx cucumber-js --profile smoke          (smoke profile)
//   npx cucumber-js --profile regression     (regression profile)
//   npx cucumber-js --profile ci             (CI profile)
//   npx cucumber-js --profile single <feature>[:<line>]   (one feature, for ATDD and debugging)

const common = {
  require: ['tests/e2e/support/hooks.ts', 'tests/e2e/step_definitions/**/*.ts'],
  requireModule: ['ts-node/register'],
  publishQuiet: true,
};

module.exports = {
  // ── Default: run all scenarios except @wip ──────────────────────────────
  default: {
    ...common,
    paths: ['tests/e2e/features/**/*.feature'],
    tags: 'not @wip and not @manual',
    format: [
      'progress',
      'html:tests/e2e/reports/cucumber-report.html',
      'json:tests/e2e/reports/cucumber-report.json',
    ],
  },

  // ── Smoke: fast sanity check — @smoke tagged scenarios only ─────────────
  smoke: {
    ...common,
    paths: ['tests/e2e/features/**/*.feature'],
    tags: '@smoke and not @wip and not @manual',
    format: [
      'progress',
      'html:tests/e2e/reports/smoke-report.html',
      'json:tests/e2e/reports/smoke-report.json',
    ],
  },

  // ── Regression: full suite — @regression tagged scenarios ───────────────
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
    format: [
      'progress',
      'html:tests/e2e/reports/regression-report.html',
      'json:tests/e2e/reports/regression-report.json',
    ],
  },

  // ── CI: all non-wip with JUnit XML for GitHub Actions ───────────────────
  ci: {
    ...common,
    paths: ['tests/e2e/features/**/*.feature'],
    tags: 'not @wip and not @manual',
    format: [
      'progress',
      'html:tests/e2e/reports/cucumber-report.html',
      'json:tests/e2e/reports/cucumber-report.json',
      'junit:tests/e2e/reports/junit-report.xml',
    ],
  },

  // ── Single: one feature from the CLI, for ATDD and debugging ────────────
  // Run it alone: Cucumber.js appends CLI paths to a profile's paths.
  single: {
    ...common,
    paths: [],
    tags: 'not @wip and not @manual',
    format: ['progress'],
  },
};
