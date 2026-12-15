import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Linter } from 'eslint';
import plugin from '../index.js';
import { cases as depthCases } from './cases/max-expression-depth.js';
import { cases as nameCases } from './cases/name-before-use.js';
import { cases as chainCases } from './cases/no-chained-array-method.js';

/** The examples of each readability rule. Each `after` must pass every rule of the config, not only its own. */
const CASES_BY_RULE = {
    'max-expression-depth': depthCases,
    'name-before-use': nameCases,
    'no-chained-array-method': chainCases,
};

const DEFAULT_LANGUAGE = { ecmaVersion: 'latest', sourceType: 'module' };
const linter = new Linter();

/** Each finding of the readability config on `code`, one line each. */
function findingsIn(code, languageOptions) {
    const config = { plugins: { 'ai-feedback': plugin }, rules: plugin.configs.readability.rules, languageOptions };
    const messages = linter.verify(code, config);
    const findings = messages.map(message => `${message.ruleId} ${message.line}:${message.column} ${message.message}`);
    return findings;
}

/** Asserts that `after` gives no finding of any readability rule. */
function assertPasses(name, after, languageOptions) {
    const findings = findingsIn(after, languageOptions);
    const listed = findings.join('\n');
    const failure = `${name} fails other readability rules:\n${listed}`;
    assert.deepEqual(findings, [], failure);
}

/** A rule ID without the plugin and config prefix. */
const shortId = id => id.replace('ai-feedback/readability/', '');

it('reads the cases of every rule in the readability config', () => {
    const ids = Object.keys(plugin.configs.readability.rules);
    const shortIds = ids.map(shortId);
    const configured = new Set(shortIds);
    const ruleNames = Object.keys(CASES_BY_RULE);
    const covered = new Set(ruleNames);
    assert.deepEqual(configured, covered);
});

const ruleCases = Object.entries(CASES_BY_RULE);
for (const [rule, cases] of ruleCases) {
    const suite = `readability afters: ${rule}`;
    describe(suite, () => {
        for (const { source, after, languageOptions = DEFAULT_LANGUAGE } of cases) {
            const name = `${rule}: ${source}`;
            it(name, () => {
                assertPasses(name, after, languageOptions);
            });
        }
    });
}
