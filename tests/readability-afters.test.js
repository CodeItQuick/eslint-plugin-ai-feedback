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
    return messages.map(message => `${message.ruleId} ${message.line}:${message.column} ${message.message}`);
}

/** Asserts that `after` gives no finding of any readability rule. */
function assertPasses(name, after, languageOptions) {
    const findings = findingsIn(after, languageOptions);
    assert.deepEqual(findings, [], `${name} fails other readability rules:\n${findings.join('\n')}`);
}

it('reads the cases of every rule in the readability config', () => {
    const configured = Object.keys(plugin.configs.readability.rules).map(id => id.replace('ai-feedback/readability/', ''));
    const covered = Object.keys(CASES_BY_RULE);
    assert.deepEqual(new Set(configured), new Set(covered));
});

for (const [rule, cases] of Object.entries(CASES_BY_RULE)) {
    describe(`readability afters: ${rule}`, () => {
        for (const { source, after, languageOptions = DEFAULT_LANGUAGE } of cases) {
            const name = `${rule}: ${source}`;
            it(name, () => assertPasses(name, after, languageOptions));
        }
    });
}
