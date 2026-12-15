import { it } from 'node:test';
import assert from 'node:assert/strict';
import plugin from '../index.js';
import { checkAfters, shortId } from './support/afters.js';
import { cases as noFixedSleepCases } from './cases/no-fixed-sleep.js';
import { cases as noFixedSleepInHelperCases } from './cases/no-fixed-sleep-in-helper.js';
import { cases as heldReadCases } from './cases/no-held-read.js';
import { cases as namedValueCases } from './cases/no-named-expected-value.js';
import { cases as ownMockCases } from './cases/no-own-module-mock.js';

/**
 * The examples of each writing-tests rule. Each `after` must pass every rule of the config, not only its own.
 * The check uses `writing-tests-info`, because only that config holds every writing-tests rule.
 */
const CASES_BY_RULE = {
    'no-fixed-sleep': noFixedSleepCases,
    'no-fixed-sleep-in-helper': noFixedSleepInHelperCases,
    'no-held-read': heldReadCases,
    'no-named-expected-value': namedValueCases,
    'no-own-module-mock': ownMockCases,
};

const { rules } = plugin.configs['writing-tests-info'];

it('reads only rules of the writing-tests-info config', () => {
    const ids = Object.keys(rules);
    const shortIds = ids.map(shortId);
    const configured = new Set(shortIds);
    const ruleNames = Object.keys(CASES_BY_RULE);
    const isUnconfigured = name => !configured.has(name);
    const unconfigured = ruleNames.filter(isUnconfigured);
    assert.deepEqual(unconfigured, []);
});

checkAfters('writing-tests', rules, CASES_BY_RULE);
