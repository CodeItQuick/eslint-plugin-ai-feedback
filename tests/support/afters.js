// Checks the `after` of each real example against every rule of a config, not only its own rule.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Linter } from 'eslint';
import plugin from '../../index.js';

const DEFAULT_LANGUAGE = { ecmaVersion: 'latest', sourceType: 'module' };
/** An example without a file name is linted as a test file. */
const DEFAULT_FILENAME = 'spec.test.js';

/** Each finding of the rules on `code`, one line each. */
function findingsIn(code, rules, example) {
    const { filename = DEFAULT_FILENAME, languageOptions, cwd } = example;
    const language = { ...DEFAULT_LANGUAGE, ...languageOptions };
    // An unused disable comment is the linter's report, not a rule's. A real example can carry one.
    const linterOptions = { reportUnusedDisableDirectives: 'off' };
    const config = { files: ['**'], plugins: { 'ai-feedback': plugin }, rules, languageOptions: language, linterOptions };
    const linter = new Linter({ cwd });
    const messages = linter.verify(code, config, filename);
    const findings = messages.map(message => `${message.ruleId} ${message.line}:${message.column} ${message.message}`);
    return findings;
}

/** Asserts that the `after` of `example` gives no finding of any rule in `rules`. */
function assertPasses(name, example, rules) {
    const findings = findingsIn(example.after, rules, example);
    const listed = findings.join('\n');
    const failure = `${name} fails other rules of its config:\n${listed}`;
    assert.deepEqual(findings, [], failure);
}

/** A rule ID without the plugin prefix and its config folder: `name-before-use`. */
export const shortId = id => id.replace(/^ai-feedback\/[\w-]+\//, '');

/** Runs one test for each `after` in `casesByRule`, linted with every rule of `rules`. */
export function checkAfters(configName, rules, casesByRule) {
    const ruleCases = Object.entries(casesByRule);
    for (const [rule, cases] of ruleCases) {
        const suite = `${configName} afters: ${rule}`;
        describe(suite, () => {
            for (const example of cases) {
                const name = `${rule}: ${example.source}`;
                it(name, () => {
                    assertPasses(name, example, rules);
                });
            }
        });
    }
}
