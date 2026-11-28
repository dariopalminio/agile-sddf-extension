# test-living-spec-cucumber

Maintain executable Cucumber living specifications. Gherkin features live under the repository's
`specs/features/` directory by domain and capability. Each app has a single E2E suite in its own
`tests/e2e/`, containing step definitions, support files, and Page Objects. Multi-app integration
uses a dedicated workspace package at repository-root `tests/e2e/`, created only when a concrete
flow requires multiple apps. Both scopes discover `.feature` files directly from `specs/features/`.

Scenarios tagged `@manual` stay in the same feature files as documentation and a tester checklist.
Automated commands and CI/CD profiles exclude them with `not @manual`, preserving cumulative
run levels. An optional tagged `Before` hook may mark them as `pending`; filtering keeps them
out of CI because pending results can fail strict runs.

## Installation

From the project where you want to use the skill, install it from the published repository.
[Skills CLI reference](https://github.com/vercel-labs/skills/blob/main/docs/commands.md)

```sh
npx skills add dariopalminio/agile-sddf-extension --skill test-living-spec-cucumber
```

To try the version in a local checkout, run this from the root of this repository.

```sh
npx skills add ./skills/test-living-spec-cucumber
```

## Usage

Ask your agent to use the skill when adding a scenario, reorganizing a feature, or fixing
Cucumber discovery in an existing suite. Include the behavior and the app or package that runs
the tests. If the project has several runners, include the test command or profile name.

> Use `test-living-spec-cucumber` to document how a shopper cancels a pending order in the
> `shopping` domain and `manage-orders` capability. The Cucumber runner starts in
> `apps/storefront/` and uses `npm run test:bdd`. Reuse its existing steps and verify the
> affected scenario.

The skill runs `npm run typecheck:e2e` and `npm run lint:e2e` in the owning app or multi-app
package before checking Cucumber discovery and step bindings. It runs the affected scenarios
when the test environment is available and reports static-check or execution blockers.

## Resources

- [Skill instructions](SKILL.md)
- [Cucumber.js monorepo example](references/cucumber-js-monorepo.md)
- [Evaluation cases](evals/evals.json)

## License

MIT. [Repository license](../../LICENSE)
