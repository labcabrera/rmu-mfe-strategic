# Testing

This document describes how rmu-mfe-strategic is verified and how to run its checks. It is intended for developers working on the project.

## Strategy

Only the pure rule modules are unit tested: the functions that preview a result in the screen before the API computes it, kept apart from the components so they can run without a browser. The pages themselves compose components and call functions of rmu-react-shared-lib, and that library has the unit tests of the API clients, the rules and the components. The rest is verified statically: the linter and the type checker, and that the production bundle builds.

Behaviour is checked by hand in the browser, through the gateway of rmu-platform, with the dev server taking the place of the container. The end-to-end tests of rmu-platform (`e2e/` in that project) sign in through the shell and open the main routes of this remote.

## Test types

| Type | Scope | Location | Tooling |
| --- | --- | --- | --- |
| Static analysis | Lint rules, including that every visible text is translated | `src/` | ESLint |
| Type check | The whole source, against the types of the shared library | `src/` | TypeScript |
| Unit | Rule modules of traits, skills, health, rest, crafting and the chronicle | `src/**/*.test.ts`, next to the module they test | Vitest |
| End to end | Sign-in and the routes of the remotes | `e2e/` of rmu-platform | Playwright |

## Running the tests

| Command | What it runs |
| --- | --- |
| `pnpm run lint` | ESLint over `src`. It must report no errors. |
| `pnpm exec tsc --noEmit` | The type check. |
| `pnpm run test` | The unit tests, once. `pnpm exec vitest run <file>` runs one file. |
| `make build` | The production bundle. |

The CI workflow runs the four of them. The Makefile has no target that groups them, and `package.json` has no script for the type check.

## Test data

Not applicable. The unit tests build their own values in each test file and there is no `testdata/` directory. Manual checks use the data of the local stack of rmu-platform.

## Quality criteria

The build fails on any lint error, on a type error, on a failing test and when the bundle does not build. Lint warnings do not fail it. No coverage threshold applies.
