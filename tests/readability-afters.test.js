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

/** Each `after` that fails another readability rule today, by test name. A fix must remove its entry. */
const KNOWN_FAILURES = new Set([
    'max-expression-depth: recommendation-engine-products/index.js:56',
    'max-expression-depth: trivia-dota-2/domain/scripts/checks/lesson-check.ts:230',
    'max-expression-depth: trivia-dota-2/domain/scripts/checks/lesson-check.ts:355',
    'max-expression-depth: trivia-dota-2/domain/scripts/checks/lesson-check.ts:67',
    'max-expression-depth: trivia-dota-2/domain/scripts/generate-citations.mjs:245',
    'max-expression-depth: trivia-dota-2/domain/src/questioners/folklore-questioner.ts:136',
    'max-expression-depth: trivia-dota-2/frontend/scripts/check-tokens.mjs:21',
    'max-expression-depth: trivia-dota-2/server/src/app.js:567',
    'max-expression-depth: trivia-dota-2/server/src/branch-progress.js:73',
    'max-expression-depth: trivia-dota-2/server/src/schema-check.js:50',
    'no-chained-array-method: PokerHandRangeRubyReact/backend/cdk-sample/lib/my-rails-fargate-stack.ts:67',
    'no-chained-array-method: TddSqlLite/typescript/src/Database/Table.ts:33',
    'no-chained-array-method: cli/lib/base-cmd.js:51',
    'no-chained-array-method: cli/lib/commands/cache.js:233',
    'no-chained-array-method: recommendation-engine-products/index.js:58',
    'no-chained-array-method: trivia-dota-2/domain/scripts/checks/lesson-check.ts:230',
    'no-chained-array-method: trivia-dota-2/domain/scripts/checks/lesson-check.ts:355',
    'no-chained-array-method: trivia-dota-2/domain/scripts/checks/lesson-check.ts:67',
    'no-chained-array-method: trivia-dota-2/domain/scripts/generate-citations.mjs:245',
    'no-chained-array-method: trivia-dota-2/server/src/app.js:567',
]);

const DEFAULT_LANGUAGE = { ecmaVersion: 'latest', sourceType: 'module' };
const linter = new Linter();

/** Each finding of the readability config on `code`, one line each. */
function findingsIn(code, languageOptions) {
    const config = { plugins: { 'ai-feedback': plugin }, rules: plugin.configs.readability.rules, languageOptions };
    const messages = linter.verify(code, config);
    return messages.map(message => `${message.ruleId} ${message.line}:${message.column} ${message.message}`);
}

/** The check for an `after` that must pass. */
function assertPasses(name, after, languageOptions) {
    const findings = findingsIn(after, languageOptions);
    assert.deepEqual(findings, [], `${name} fails other readability rules:\n${findings.join('\n')}`);
}

/** The check for a known failure: it must still fail, so that a fix removes it from the list. */
function assertStillFails(name, after, languageOptions) {
    const findings = findingsIn(after, languageOptions);
    assert.notEqual(findings.length, 0, `${name} passes now. Remove it from KNOWN_FAILURES.`);
}

for (const [rule, cases] of Object.entries(CASES_BY_RULE)) {
    describe(`readability afters: ${rule}`, () => {
        for (const { source, after, languageOptions = DEFAULT_LANGUAGE } of cases) {
            const name = `${rule}: ${source}`;
            // The case table chooses the check, so that no test body branches.
            if (KNOWN_FAILURES.has(name)) it(`${name} (known failure)`, () => assertStillFails(name, after, languageOptions));
            else it(name, () => assertPasses(name, after, languageOptions));
        }
    });
}
