# eslint-plugin-ai-feedback

ESLint rules that replace checks that a skill gave an AI agent in prose or in a custom script.
A lint error reaches the agent in the editor loop, with a file, a line and a fix.

Each rule message tells the agent what is wrong and what to do.

## Use

```js
// eslint.config.js
import aiFeedback from 'eslint-plugin-ai-feedback';

export default [aiFeedback.configs['writing-tests']];
```

For TypeScript test files, add the `typescript-eslint` parser for the same `files` glob.

## Configs

### `writing-tests`

Started as a port of the writing-tests skill's `validate-tests.mjs`, which is deprecated. This config is now the reference.
Each severity keeps the validator's split for now: a validator failure is an `error`, and a validator warning is a `warn`.
Each rule ID has the `writing-tests/` prefix, for example `ai-feedback/writing-tests/no-focused-test`.

| Rule | Level | Catches |
|------|-------|---------|
| `no-control-flow-in-test` | error | `if`, `switch`, `try`, ternary, `&&`, `\|\|`, `??`, loops, `forEach` in a test body |
| `no-focused-test` | error | `.only` |
| `require-assertion` | error | a test with no `expect`, `assert` or `.should` |
| `no-folded-comparison` | error | `expect(a === b).toBe(true)`, `assert(a > b)` |
| `no-imported-expected-value` | error | an expected value that is a SCREAMING_CASE import from the code under test |
| `no-duplicate-test-body` | error | two tests with the same body in one file |
| `no-copied-helper` | error | a top-level helper or string constant with the same body as one in another spec file, under any name |
| `no-unrestored-fake` | error | a fake timer, spy, stub or env stub with no restore in an after-hook, also when an imported support helper sets it |
| `no-ambient-input` | error | `Date.now()`, `new Date()`, `Math.random()` in a test body, in a file that does not control them |
| `no-fixed-sleep` | error | `waitForTimeout()`, `setTimeout()` without fake timers, in a test body |
| `no-unawaited-async-assertion` | error | `resolves`, `rejects`, `expect.poll` and Playwright web-first matchers with no `await` |
| `no-one-time-read-assertion` | error | Playwright `expect(await locator.isVisible())` |
| `no-weak-assertion` | warn | `toBeDefined()`, `toBeTruthy()`, `> 0`, `typeof`, `xs.every(…)` collapsed to a boolean |
| `no-console-in-test` | warn | `console.log` in a test body |
| `no-control-flow-in-helper` | warn | a branch or loop in a test-file helper or hook |
| `no-ambient-input-in-helper` | warn | the same as `no-ambient-input`, in a test-file helper or hook |
| `no-fixed-sleep-in-helper` | warn | the same as `no-fixed-sleep`, in a test-file helper or hook |
| `no-named-expected-value` | warn | an expected value that is a module-level `const` for a literal |
| `no-computed-expected-value` | warn | an expected value computed with arithmetic, such as `amount * 1.08` |
| `no-env-in-test` | warn | `process.env` in a test, in a file that does not stub it |
| `no-network-in-test` | warn | `fetch("https://…")` and similar in a test, in a file that does not stub the network |
| `no-held-read` | warn | Playwright `const n = await locator.count()`, then `expect(n)` |
| `no-shared-state` | warn | a `let` that a test assigns and no `beforeEach` resets |
| `no-same-name-helper` | warn | one helper name with a different body in another spec file |
| `max-test-lines` | warn | a test body over 30 lines. Set `{ max }` to change the limit. |

### `writing-tests-info`

The `writing-tests` rules, plus these info rules as warnings:

| Rule | Catches |
|------|---------|
| `no-own-module-mock` | `vi.mock('./…')` or `jest.mock('@/…')` of a module of the project |
| `no-reassigned-let-in-test` | a `let` that a test declares and then reassigns |

### `readability`

Reports dense code in any source file. Each rule is `warn`.
Each rule ID has the `readability/` prefix, for example `ai-feedback/readability/max-expression-depth`. The config has no `files` glob, so it applies to every file that your config lints.

The config also turns on ESLint's core rule [`curly`](https://eslint.org/docs/latest/rules/curly) with `"all"`. It asks for braces around the body of every `if`, `else`, `for`, `while` and `do`, and `eslint --fix` adds them.

```js
export default [aiFeedback.configs.readability];
```

The test file of each rule holds 10 before and after pairs from real code.

#### `max-expression-depth`

Reports a statement that nests calls, `new`, functions and ternaries more than `max` levels deep. The default `max` is 3. At 3, `keys.filter(key => !known.includes(key))` is the limit.

- An object or array literal adds a level only if it holds a call or a function. A plain data literal does not count.
- Each link of a chain adds a level. Thus `a.map(f).filter(g).join()` has depth 3.
- A block body starts the count again at zero. A callback with a block body therefore splits the depth.

#### `name-before-use`

Reports a value that the code computes inline in the place where it consumes the value. The message tells the agent to put the value in a `const` with a name.

- The source of a `for...of` loop must be a name: an identifier, `this`, or a member chain on one of them. Thus `for (const map of [a, b])` fails.
- A call argument and a `new` argument must be a value: a name, a literal, or a literal of names and literals. Thus `add(key.slice(prefixLength))` fails, and `report({ node, data: { name } })` passes.
- The value of a `return` statement must make no call. Thus `return coveredClasses.some(hasName)` fails, and `return object === 'axios' || isNodeCall` passes.
- The receiver of a method call must be a name. Thus `['http', 'https'].includes(x)` and `getUser().save()` fail.
- A condition can hold one operation. Each call, `new`, operator, `await` and template with expressions counts as one. `!` is free. A callback counts as one, and its body is not read.

Some forms are exempt:

- A callback is a value if the value that it returns makes no call. Thus `rows.map(row => row.id)` passes, and `names.some(name => hasClass(tag, name))` fails. The message tells the agent to put the callback in a `const` with a name.
- A pass-through callback is a value. It calls a name, or a method on a name, with the parameters of the arrow in order. Thus `stems.map(stem => raw(stem))` and `ids.filter(id => seen.has(id))` pass. The other form, `stems.map(raw)`, fails `unicorn/no-array-callback-reference`.
- An arrow block body that is one `return` is judged like an expression body. Thus `q => { return set.has(q.tags[1]); }` fails like `q => set.has(q.tags[1])`. A block body with more statements passes, so a `const` with a name before the `return` is the fix.
- A concise arrow body is not a `return` statement, and the only `return` of an arrow body is not one either. Thus `const isOpen = row => row.open && isToday(row.date)` passes.
- `import.meta` and `new.target` are names. Thus `import.meta.glob('./views/*.vue')` passes. Vite rewrites the call only when it is written literally, so a `const` for `import.meta` breaks it.
- The chain after `expect(x)` is the assertion. Thus `expect(actual).not.toBe(3)` passes.

The rule also reports each chain that `no-chained-array-method` reports, because the receiver of the second call is a call.

#### `no-chained-array-method`

Reports an array method that is called on the result of another array method, such as `rows.filter(isOpen).map(toLine)`. The message tells the agent to put each result in a `const` with a name.

- The rule finds array methods by name, because ESLint has no types. A string method with the same name, such as `slice`, also counts.
- `keys`, `values` and `entries` do not count, so `Object.entries(x).map(f)` passes.
- A call inside a callback is not a chain. Thus `keys.filter(key => !known.includes(key))` passes.

## Cross-file rules

`no-copied-helper`, `no-same-name-helper` and `no-unrestored-fake` read files other than the one that ESLint lints.

- `no-copied-helper` and `no-same-name-helper` read every test file under the working directory. If `.claude/writing-tests/config.json` lists `roots`, they read only those roots.
- `no-unrestored-fake` reads each module that the spec imports from a relative path, one level deep.
- A file that does not parse is skipped.
- Each copy of a pair gets a report.

## Origin

The `writing-tests` config started as a port of `validate-tests.mjs`. The plugin kept parity with it until the validator was deprecated.
`tests/e2e/` holds the validator's end-to-end cases, which this repository now owns. Each case lints a folder and compares the exit status and the kind, file and line of each finding.
`require-assertion` counts a call only when a callee name starts with `expect` or `assert`, or ends with `Assert`.

## Test

```powershell
npm test
```
