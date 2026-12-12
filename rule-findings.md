# Rule problems found in real code

Six agents read real test code to collect 10 examples for each rule. They did not change a rule. This list holds
each problem that they found. Each item gives the rule, the problem, and one real source.

## False positives

| Rule | Problem | Source |
|---|---|---|
| `no-computed-expected-value` | Reports a value that relates two values that the test read. The message allows that. | trivia-dota-2 `server/tests/role-test-crediting.test.js:189`: `toBe(first.questionsRemaining - 10)`. Also `domain/tests/game.test.ts:831`. |
| `require-assertion` | Does not count a capitalized `Should(...)` call as an assertion. | trivia `nodejs/src/game.spec.js:9` |
| `require-assertion` | Reports a test whose only assertion is in a helper that is not named `expect*` or `assert*`. | ntk148v/clicklens `e2e/auth.spec.ts#L9`: `await login(page)` |
| `require-assertion` | Reports a test that checks itself through a `done` counter. Borderline. | primus/primus `test/primus.test.js#L743` |
| `no-control-flow-in-test` | Reports a ternary inside a `jest.fn` stub that routes by argument. The test asserts the same thing on each run. | cacheing-strategies `test/sportsScore.test.js:128` |
| `no-network-in-test` | Reports a local variable named `fetch`. | sveltejs/kit `load_data.spec.js` |
| `no-network-in-test` | Reports a file that stubs fetch with `vi.spyOn(window, 'fetch')`, uses `axios-mock-adapter`, or assigns `global.fetch`. | DataDog/browser-sdk `fetch.spec.ts` |
| `no-network-in-test` | Reports a call to `localhost` on a server that the test starts. | express-zod-api `example/index.spec.ts` |
| `no-one-time-read-assertion` | Reports a read inside `expect(async () => …).toPass()`. `no-held-read` exempts that block. | trivia-dota-2@bf0ec32e `e2e/journeys.spec.ts` |
| `no-unawaited-async-assertion` | Reports an awaited chain that ends in `.catch(...)`. | latch-code/latch `e2e/attachments.e2e.ts#L491` |
| `no-unrestored-fake` | Reports a fake that a `finally` block restores. A `finally` runs when an assertion fails. | LibreChat `api/server/services/OpenIDRefreshFlight.spec.js#L285` |
| `no-shared-state` | Reports a `let` that each test assigns before it reads it. The result does not depend on test order. | shopware `sw-product-detail.back-button.spec.ts#L51` |

## Missed findings

| Rule | Problem | Source |
|---|---|---|
| `no-network-in-test` | Does not read a `before()` hook. | sgraphics/near-compiler-api |
| `no-network-in-test` | Does not read a URL inside an `axios(config)` object. | — |
| `no-imported-expected-value` | Does not read a `require(...)` that is not destructured. | trivia-dota-2 `server/tests/app.test.js:180` |
| `no-imported-expected-value` | Does not read a name inside an object expected value. | sinumerik-highlight `shapeFile.test.js:73` |
| `no-named-expected-value` | Does not read `BASE_URL + '/path'`, or a constant declared inside a `describe`. | leafygreen-ui `utils.spec.ts:34` |
| `no-folded-comparison` | Does not read a comparison inside `&&` or `||`. | claude-task-master: `expect(mode === 'common' \|\| mode === undefined).toBe(true)` |

## Message and config problems

- The Playwright rules turn on for any `@playwright/test` import, a type-only import included. A file that asserts with
  vitest then gets advice that it cannot follow. Source: homarr `e2e/onboarding.spec.ts`.
- The `no-env-in-test` message tells a Playwright e2e spec to use "your runner's env stub". Playwright has none.
- The `no-ambient-input-in-helper` message advises fake timers for `Date.now()` used only for a unique name. A counter
  or `mkdtemp` is the fix there.

## A bug in lib/files.js

The parse cache in `lib/files.js` is keyed by path and modification time, not by parser options. If a neighbor
file fails to parse once, for example JSX read without `ecmaFeatures.jsx`, it stays skipped for a later lint that can
parse it. The cross-file test files work around this: each new case parses JSX.

## Example gaps

- `no-focused-test` has 9 examples, not 10. No local project has a real `.only`, and the search found no tenth
  example in a repository with an accepted license.
- `no-fixed-sleep-in-helper` has little variety: 9 of its 10 examples are the same JavascriptKata `beforeEach` sleep.
