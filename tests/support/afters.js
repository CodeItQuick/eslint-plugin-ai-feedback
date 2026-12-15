// Checks the `after` of each real example against every rule of a config, not only its own rule.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import nodePath from 'node:path';
import { fileURLToPath } from 'node:url';
import { Linter } from 'eslint';
import plugin from '../../index.js';

const DEFAULT_LANGUAGE = { ecmaVersion: 'latest', sourceType: 'module' };
/** An example without a file name is linted as a test file. */
const DEFAULT_FILENAME = 'spec.test.js';
/**
 * The cross-file rules read the test files under `cwd`. The case modules folder holds none, so an example without a
 * file is not compared with the tests of this repository. An example with a file runs from the folder of that file.
 */
const here = import.meta.url;
const CASES_FOLDER = new URL('../cases/', here);
const DEFAULT_CWD = fileURLToPath(CASES_FOLDER);

function cwdOf(example) {
    if (example.cwd) {
        return example.cwd;
    }
    const folder = example.filename ? nodePath.dirname(example.filename) : DEFAULT_CWD;
    return folder;
}

/** Each finding of the rules on `code`: its short rule ID, and one line that names it. */
function findingsIn(code, rules, example) {
    const { filename = DEFAULT_FILENAME, languageOptions } = example;
    const cwd = cwdOf(example);
    const language = { ...DEFAULT_LANGUAGE, ...languageOptions };
    // An unused disable comment is the linter's report, not a rule's. A real example can carry one.
    const linterOptions = { reportUnusedDisableDirectives: 'off' };
    const config = { files: ['**'], plugins: { 'ai-feedback': plugin }, rules, languageOptions: language, linterOptions };
    const linter = new Linter({ cwd });
    const messages = linter.verify(code, config, filename);
    const findings = messages.map(toFinding);
    return findings;
}

function toFinding(message) {
    const ruleId = message.ruleId ?? 'parse';
    const rule = shortId(ruleId);
    const text = `${message.ruleId} ${message.line}:${message.column} ${message.message}`;
    return { rule, text };
}

/**
 * The findings that `keeps` does not list, and the kept rules that gave no finding.
 * Each entry of `keeps` accounts for one finding of its rule.
 */
export function unaccounted(findings, keeps) {
    const unlisted = [...findings];
    const stale = [];
    for (const { rule } of keeps) {
        const index = unlisted.findIndex(finding => finding.rule === rule);
        if (index === -1) {
            stale.push(rule);
        } else {
            unlisted.splice(index, 1);
        }
    }
    return { unlisted, stale };
}

const hasNoReason = keep => !keep.reason;

/**
 * Asserts that the `after` of `example` gives no finding of any rule in `rules`, except the findings in its `keeps`.
 * A kept finding is one that its rule message says to keep, such as a helper loop that only drives the app.
 */
function assertPasses(name, example, rules) {
    const { keeps = [] } = example;
    const findings = findingsIn(example.after, rules, example);
    const { unlisted, stale } = unaccounted(findings, keeps);
    const texts = unlisted.map(finding => finding.text);
    const listed = texts.join('\n');
    const failure = `${name} fails other rules of its config:\n${listed}`;
    assert.deepEqual(texts, [], failure);
    const staleFailure = `${name} keeps findings that its after does not give`;
    assert.deepEqual(stale, [], staleFailure);
    const unexplained = keeps.filter(hasNoReason);
    const reasonFailure = `${name} keeps a finding with no reason`;
    assert.deepEqual(unexplained, [], reasonFailure);
}

/** A rule ID without the plugin prefix and its config folder: `name-before-use`. */
export const shortId = id => id.replace(/^ai-feedback\/[\w-]+\//, '');

/** True for a rule of this plugin, false for a core ESLint rule such as `curly`, which has no case module. */
export const isPluginId = id => id.startsWith('ai-feedback/');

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
