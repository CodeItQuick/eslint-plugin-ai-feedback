# Jira Backlog: eslint-plugin-ai-feedback

## Epics

| ID | Epic | Description |
|----|------|-------------|
| E1 | Cross-checked afters | Each rule keeps its real examples in `tests/cases/`, and each `after` passes every rule of its config |
| E2 | Afters check | Make the afters check tell a finding to fix from a finding that the rule message says to keep |

---

## E1 Cross-checked afters

A rule message tells an agent what to do. The `after` of each real example is the fix that the message asks for. If
that fix breaks another rule of the same config, the agent goes from one finding to the next.

The epic covers all 30 rules: 27 `writing-tests` rules and 3 `readability` rules, from 28 rule files. The 3
`readability` rules keep their examples in `tests/cases/`. `tests/readability-afters.test.js` checks each `after`
against every `readability` rule. The 27 `writing-tests` rules keep their examples inside their test files, and nothing
checks their afters against the other rules.

**Measured on 2026-12-15.** A scratch script linted the afters of 23 `writing-tests` rules with the
`writing-tests-info` config. 54 afters fail a rule other than their own. The script could not read the example arrays
of `max-test-lines`, `no-console-in-test`, `no-copied-helper` and `no-same-name-helper`. Each ticket gives the counts
for its rules.

The check uses `writing-tests-info`, because only that config holds all 27 rules. Some failures can be artifacts of
the scratch script: a `parse` failure means that the script gave the wrong language options, and a
`no-same-name-helper` failure can come from the repository's own test files. Each ticket checks its failures again with
the real check.

**Done for each ticket in this epic:**

- Each rule of the ticket keeps its examples in `tests/cases/<rule>.js`, and its test file imports them.
- Each rule of the ticket has an entry in `CASES_BY_RULE` of the `writing-tests` afters check.
- Each `after` passes every rule of `writing-tests-info`. A fixed `after` stays a real fix of its `before`, and the
  `before` still fails its own rule.
- The test count does not go down. `npm test` and `npm run lint` pass.

**Rule coverage.** The plugin defines 30 rules from 28 files in `rules/`. Two files are factories, and each exports a
second rule as `inHelper`. Each rule ID gets its own case module.

| Rule | File in `rules/` | Case module | Ticket |
|------|------------------|-------------|--------|
| readability/max-expression-depth | max-expression-depth.js | tests/cases/max-expression-depth.js | exists |
| readability/name-before-use | name-before-use.js | tests/cases/name-before-use.js | exists |
| readability/no-chained-array-method | no-chained-array-method.js | tests/cases/no-chained-array-method.js | exists |
| writing-tests/max-test-lines | max-test-lines.js | tests/cases/max-test-lines.js | AIF-9 |
| writing-tests/no-ambient-input | no-ambient-input.js | tests/cases/no-ambient-input.js | AIF-7 |
| writing-tests/no-ambient-input-in-helper | no-ambient-input.js (`inHelper`) | tests/cases/no-ambient-input-in-helper.js | AIF-7 |
| writing-tests/no-computed-expected-value | no-computed-expected-value.js | tests/cases/no-computed-expected-value.js | AIF-4 |
| writing-tests/no-console-in-test | no-console-in-test.js | tests/cases/no-console-in-test.js | AIF-7 |
| writing-tests/no-control-flow-in-helper | no-control-flow-in-helper.js | tests/cases/no-control-flow-in-helper.js | AIF-6 |
| writing-tests/no-control-flow-in-test | no-control-flow-in-test.js | tests/cases/no-control-flow-in-test.js | AIF-6 |
| writing-tests/no-copied-helper | no-copied-helper.js | tests/cases/no-copied-helper.js | AIF-10 |
| writing-tests/no-duplicate-test-body | no-duplicate-test-body.js | tests/cases/no-duplicate-test-body.js | AIF-6 |
| writing-tests/no-env-in-test | no-env-in-test.js | tests/cases/no-env-in-test.js | AIF-7 |
| writing-tests/no-fixed-sleep | no-fixed-sleep.js | tests/cases/no-fixed-sleep.js | AIF-2 |
| writing-tests/no-fixed-sleep-in-helper | no-fixed-sleep.js (`inHelper`) | tests/cases/no-fixed-sleep-in-helper.js | AIF-2 |
| writing-tests/no-focused-test | no-focused-test.js | tests/cases/no-focused-test.js | AIF-9 |
| writing-tests/no-folded-comparison | no-folded-comparison.js | tests/cases/no-folded-comparison.js | AIF-4 |
| writing-tests/no-held-read | no-held-read.js | tests/cases/no-held-read.js | AIF-1 |
| writing-tests/no-imported-expected-value | no-imported-expected-value.js | tests/cases/no-imported-expected-value.js | AIF-8 |
| writing-tests/no-named-expected-value | no-named-expected-value.js | tests/cases/no-named-expected-value.js | AIF-1 |
| writing-tests/no-network-in-test | no-network-in-test.js | tests/cases/no-network-in-test.js | AIF-7 |
| writing-tests/no-one-time-read-assertion | no-one-time-read-assertion.js | tests/cases/no-one-time-read-assertion.js | AIF-5 |
| writing-tests/no-own-module-mock | no-own-module-mock.js | tests/cases/no-own-module-mock.js | AIF-1 |
| writing-tests/no-reassigned-let-in-test | no-reassigned-let-in-test.js | tests/cases/no-reassigned-let-in-test.js | AIF-3 |
| writing-tests/no-same-name-helper | no-same-name-helper.js | tests/cases/no-same-name-helper.js | AIF-10 |
| writing-tests/no-shared-state | no-shared-state.js | tests/cases/no-shared-state.js | AIF-3 |
| writing-tests/no-unawaited-async-assertion | no-unawaited-async-assertion.js | tests/cases/no-unawaited-async-assertion.js | AIF-5 |
| writing-tests/no-unrestored-fake | no-unrestored-fake.js | tests/cases/no-unrestored-fake.js | AIF-3 |
| writing-tests/no-weak-assertion | no-weak-assertion.js | tests/cases/no-weak-assertion.js | AIF-4 |
| writing-tests/require-assertion | require-assertion.js | tests/cases/require-assertion.js | AIF-4 |

### AIF-1 · Check the afters of the three clean rules against the whole config
**Type:** Test | **Priority:** P1 | **Status:** ✅ Done
**Discovered by:** the afters measurement of 2026-12-15 | **Depends on:** nothing

`no-held-read`, `no-named-expected-value` and `no-own-module-mock` have 0 failing afters of 30. They give the new
check a first run with no fixes mixed in, so a failure in this ticket is a defect of the check.

**Acceptance criteria**

- `tests/writing-tests-afters.test.js` checks each `after` in its `CASES_BY_RULE` with the `writing-tests-info` config.
- It passes the `filename` and `languageOptions` of an example to the linter, when the example has them.
- `findingsIn` and `assertPasses` move to `tests/support/`, and they take the config. `tests/readability-afters.test.js`
  uses them. `no-copied-helper` fails if two test files define them.
- A coverage test makes sure that each rule in `CASES_BY_RULE` is in the config.
- The three rules meet the epic's done list.

**Shipped:** 503a45e. `tests/support/afters.js` holds the check, used by `tests/readability-afters.test.js` and the new `tests/writing-tests-afters.test.js`. The 3 rules have case modules, and their 30 afters pass.

### AIF-2 · Fix the fixed-sleep afters that break other rules
**Type:** Test | **Priority:** P2 | **Status:** ✅ Done
**Discovered by:** the afters measurement of 2026-12-15 | **Depends on:** AIF-1

`no-fixed-sleep` has 7 of 10 afters that fail `no-reassigned-let-in-test`. `no-fixed-sleep-in-helper` has 3 of 10 that
fail `require-assertion`. An agent that follows the sleep message gets a second finding at once. These rules have the
most failures, so the check pays off first here.

**Acceptance criteria**

- Both rules meet the epic's done list.
- `no-fixed-sleep` and `no-fixed-sleep-in-helper` come from one factory. Each rule keeps its own case module.

**Shipped:** 3c8c7f3. The cache afters move a clock object instead of a reassigned let. Three kata excerpts lost their assertions, and they now end as the real tests do.

### AIF-3 · Fix the test-state afters that break other rules
**Type:** Test | **Priority:** P2 | **Status:** ✅ Done
**Discovered by:** the afters measurement of 2026-12-15 | **Depends on:** AIF-1

`no-unrestored-fake` has 6 of 10 failing afters (`no-control-flow-in-helper`, `no-weak-assertion`, and parse failures).
`no-shared-state` has 2 of 9 (`require-assertion`, `no-weak-assertion`). `no-reassigned-let-in-test` has 1 of 10
(`no-control-flow-in-test`).

**Acceptance criteria**

- The three rules meet the epic's done list.
- The `no-unrestored-fake` test file names its array `examples`. Its module exports it as `cases`.
- Examples that read `tests/fixtures/support/stubs.js` keep their file name in the check.

**Shipped:** 2bd1557. The 3 rules have case modules. The wolf example holds its real test body. The check ignores unused disable comments, which are the linter's report.

### AIF-4 · Fix the assertion afters that break other rules
**Type:** Test | **Priority:** P2 | **Status:** ✅ Done
**Discovered by:** the afters measurement of 2026-12-15 | **Depends on:** AIF-1

`no-folded-comparison` has 5 of 10 failing afters, across 4 other rules. `require-assertion` has 3 of 10 (parse,
`no-weak-assertion`, `no-ambient-input`). `no-weak-assertion` has 1 of 10, and `no-computed-expected-value` has 1 of 10.

**Acceptance criteria**

- The four rules meet the epic's done list.
- The `require-assertion` examples that parse JSX keep their `languageOptions`. Its `valid` list uses
  `cases.map(afterCase)`.

**Shipped:** 3781d86. The 4 rules have case modules. The multi-gekko after asserted the result of `run()`, which returns nothing, and it now reads `package.json`.

### AIF-5 · Fix the async-assertion afters that break other rules
**Type:** Test | **Priority:** P2 | **Status:** ✅ Done
**Discovered by:** the afters measurement of 2026-12-15 | **Depends on:** AIF-1

`no-unawaited-async-assertion` has 2 of 10 failing afters (`no-fixed-sleep`, `no-held-read`).
`no-one-time-read-assertion` has 1 of 10 (`no-weak-assertion`). An after that waits with a sleep, or that holds a read
in a variable, swaps one timing problem for another.

**Acceptance criteria**

- Both rules meet the epic's done list.

**Shipped:** f4a845e. Both rules have case modules. A fixed wait and a held `evaluate()` read are gone from the afters.

### AIF-6 · Fix the control-flow afters that break other rules
**Type:** Test | **Priority:** P2 | **Status:** ✅ Done
**Discovered by:** the afters measurement of 2026-12-15 | **Depends on:** AIF-1

`no-control-flow-in-test` has 3 of 10 failing afters (`no-unrestored-fake`, `no-weak-assertion`).
`no-control-flow-in-helper` has 1 of 10, and `no-duplicate-test-body` has 1 of 10 (`no-control-flow-in-test`). A
branch that moves between a test and a helper breaks the other rule of the pair.

**Acceptance criteria**

- The three rules meet the epic's done list.

**Shipped:** 8f2aefc. The 3 rules have case modules. The check runs an example from its own folder, or from `tests/cases/`, so the cross-file rules do not read this repository's tests.

### AIF-7 · Fix the uncontrolled-input afters that break other rules
**Type:** Test | **Priority:** P2 | **Status:** ✅ Done
**Discovered by:** the afters measurement of 2026-12-15 | **Depends on:** AIF-1

`no-ambient-input` has 3 of 10 failing afters (`no-weak-assertion`, `no-control-flow-in-test`,
`no-reassigned-let-in-test`). `no-network-in-test` has 3 of 10, and `no-env-in-test` has 3 of 10
(`no-unrestored-fake`). `no-ambient-input-in-helper` has 1 of 10. The counts for `no-console-in-test` were not measured.

**Acceptance criteria**

- The five rules meet the epic's done list, `no-console-in-test` included.
- `no-ambient-input` and `no-ambient-input-in-helper` come from one factory. Each rule keeps its own case module.

**Shipped:** a117ea5. The 5 rules have case modules. The session-store after uses the real fix from trivia-dota-2.

### AIF-8 · Fix the expected-value afters that break other rules
**Type:** Test | **Priority:** P2 | **Status:** ✅ Done
**Discovered by:** the afters measurement of 2026-12-15 | **Depends on:** AIF-1

`no-imported-expected-value` has 3 of 10 failing afters (`no-unrestored-fake`, `no-control-flow-in-test`,
`no-reassigned-let-in-test`). An after that replaces an import with a constant can also fail `no-named-expected-value`,
which AIF-1 already checks.

**Acceptance criteria**

- The rule meets the epic's done list.

**Shipped:** 60856aa. The rule has a case module. A loop over factors became a case table, and a room fills through a reduce.

### AIF-9 · Check the test-shape afters against the whole config
**Type:** Test | **Priority:** P2 | **Status:** ✅ Done
**Discovered by:** the afters measurement of 2026-12-15 | **Depends on:** AIF-1

`no-focused-test` has 4 of 9 failing afters (`require-assertion`). The counts for `max-test-lines` were not measured.

**Acceptance criteria**

- Both rules meet the epic's done list.
- The `max-test-lines` afters stay inside the 20-line limit of the `writing-tests` config.

**Shipped:** bfde19f. Both rules have case modules. Four focused-test excerpts lost their assertions, and they now hold the real test bodies.

### AIF-10 · Check the cross-file afters with their fixture neighbors
**Type:** Test | **Priority:** P2 | **Status:** ✅ Done
**Discovered by:** the afters measurement of 2026-12-15 | **Depends on:** AIF-1

`no-copied-helper` and `no-same-name-helper` read other test files. Their afters were not measured. Linted from the
repository root, they compare against this repository's tests, so the result means nothing. This is the hardest case of
the check, so it comes after the simple cases.

**Acceptance criteria**

- Both rules meet the epic's done list.
- The check lints each after with its fixture file name under `tests/fixtures/`, and with a `cwd` that limits the
  neighbors to that fixture folder.
- The 2 `no-same-name-helper` failures in the measurement of `no-ambient-input-in-helper` and
  `no-control-flow-in-helper` are checked again. If they come from the repository's tests, the fix is in the check, not
  in the afters.

**Shipped:** fd6adb8. Both rules have case modules, and each example runs from its fixture folder. The 2 `no-same-name-helper` failures of the measurement came from the repository's tests. The check fixed them in AIF-6.

### AIF-11 · Require a case module for every rule
**Type:** Test | **Priority:** P2 | **Status:** ✅ Done
**Discovered by:** the readability afters check, which already does this | **Depends on:** AIF-1, AIF-2, AIF-3, AIF-4, AIF-5, AIF-6, AIF-7, AIF-8, AIF-9, AIF-10

When this ticket is done, a new rule with no case module fails `npm test`. The cases of a new rule cannot skip the
check.

The check must read the rules, not the folder and not a config. `rules/` has 28 files, but the plugin defines 30
rules, because `no-fixed-sleep.js` and `no-ambient-input.js` each export a second rule as `inHelper`. A check of the
folder misses those two. A check of one config misses the rules of the other config, and a new rule that is in no
config.

**Acceptance criteria**

- A coverage test reads `Object.keys(plugin.rules)`, all 30 IDs. It fails when `tests/cases/<rule>.js` is missing for an
  ID.
- It replaces the coverage test in `tests/readability-afters.test.js`. The afters checks stay separate for each config.
- Each `writing-tests` rule has an entry in `CASES_BY_RULE` of the `writing-tests` afters check.
- `CLAUDE.md`, section Tests: each rule ID keeps its cases in `tests/cases/<rule>.js`, and its afters check registers
  the module.

**Shipped:** 4930ea7. `tests/case-modules.test.js` fails when a rule of `plugin.rules` has no case module, or when no afters check covers it. Checked by moving `tests/cases/no-focused-test.js` away once. `CLAUDE.md` describes the rule.

### AIF-12 · Find a tenth real example for no-focused-test
**Type:** Spike | **Priority:** P3 | **Status:** ✅ Done
**Discovered by:** rule-findings.md, example gaps | **Depends on:** nothing

`no-focused-test` has 9 examples. The project rule is 10. The first search found no real `.only` in a repository with
an accepted license. The output is the answer: an example, or a record of where the search looked.

**Acceptance criteria**

- A tenth example from a repository with an MIT or Apache-2.0 license, with its `source`, `before` and `after`.
- If no example exists, the module comment records the search, and this ticket is Skipped with a condition to reopen.

**Shipped:** b083342. island.is (MIT) `propertyDetail.model.spec.ts`, found with GitHub code search. The rule has 10 examples.

### AIF-13 · Find a tenth real example for no-shared-state
**Type:** Spike | **Priority:** P3 | **Status:** ✅ Done
**Discovered by:** the no-shared-state false-positive fix, commit c82ae40 | **Depends on:** nothing

The SoftwareEngineeringDaily example became valid when the rule stopped reporting a `let` that each test assigns before
it reads it. It stays in the test file as `ASSIGNED_FIRST`. The rule now has 9 examples.

**Acceptance criteria**

- A tenth example in which one test hands a value to a later test, from a repository with an MIT or Apache-2.0 license.

**Shipped:** 53d046e. davellanedam/node-express-mongodb-jwt-rest-api-skeleton (MIT) `test/cities.js`. The rule has 10 examples.

---

## E2 Afters check

### AIF-14 · Let an after keep a finding that its rule message says to keep
**Type:** Tech Debt | **Priority:** P3 | **Status:** ✅ Done
**Discovered by:** E1, AIF-5, AIF-8 and AIF-9 | **Depends on:** nothing

The afters check fails on any finding. Some rule messages tell the agent to keep the code in some cases. The
`no-control-flow-in-helper` message says "If the helper only drives the app, keep it", and the `no-weak-assertion`
message says "If 'it exists' is the whole contract, keep it". The check cannot express that, so E1 rewrote afters to
avoid the finding:

- AIF-9 turned two fixed-count helper loops into `Array.from({ length: turns }, ...)`.
- AIF-8 turned a loop that fills a room into a `reduce` over `register` calls.
- AIF-5 turned `toBeGreaterThan(0)` on a scroll distance into `not.toBe(0)`.

Each rewrite passes the check, but it hides the same code from the rule. An agent that reads these afters learns to
dodge the rule, not to keep code that the message allows.

**Acceptance criteria**

- An example can list the findings that its `after` keeps, each with the reason from the rule message.
- The check fails when an `after` has a finding that the example does not list, or lists a finding that does not occur.
- The three rewrites above go back to the real code, with the kept finding listed.

**Shipped:** a3b5c3e. An example lists kept findings in `keeps`, each with a reason, in `tests/support/afters.js`. `tests/afters-keeps.test.js` tests the matching. The two game helpers loop again. The room fill is a helper loop, because a loop in the test body fails `no-control-flow-in-test`, and that message does not say to keep it. The scroll check uses `toBeGreaterThan(0)` again.

---

## Summary

| ID | Title | Epic | Priority | Complete? |
|----|-------|------|----------|-----------|
| AIF-1 | Check the afters of the three clean rules against the whole config | E1 Cross-checked afters | P1 | Yes |
| AIF-2 | Fix the fixed-sleep afters that break other rules | E1 Cross-checked afters | P2 | Yes |
| AIF-3 | Fix the test-state afters that break other rules | E1 Cross-checked afters | P2 | Yes |
| AIF-4 | Fix the assertion afters that break other rules | E1 Cross-checked afters | P2 | Yes |
| AIF-5 | Fix the async-assertion afters that break other rules | E1 Cross-checked afters | P2 | Yes |
| AIF-6 | Fix the control-flow afters that break other rules | E1 Cross-checked afters | P2 | Yes |
| AIF-7 | Fix the uncontrolled-input afters that break other rules | E1 Cross-checked afters | P2 | Yes |
| AIF-8 | Fix the expected-value afters that break other rules | E1 Cross-checked afters | P2 | Yes |
| AIF-9 | Check the test-shape afters against the whole config | E1 Cross-checked afters | P2 | Yes |
| AIF-10 | Check the cross-file afters with their fixture neighbors | E1 Cross-checked afters | P2 | Yes |
| AIF-11 | Require a case module for every rule | E1 Cross-checked afters | P2 | Yes |
| AIF-12 | Find a tenth real example for no-focused-test | E1 Cross-checked afters | P3 | Yes |
| AIF-13 | Find a tenth real example for no-shared-state | E1 Cross-checked afters | P3 | Yes |
| AIF-14 | Let an after keep a finding that its rule message says to keep | E2 Afters check | P3 | Yes |
