import { it } from 'node:test';
import assert from 'node:assert/strict';
import plugin from '../index.js';
import { checkAfters, shortId } from './support/afters.js';
import { cases as maxTestLinesCases } from './cases/max-test-lines.js';
import { cases as noAmbientInputCases } from './cases/no-ambient-input.js';
import { cases as noAmbientInputInHelperCases } from './cases/no-ambient-input-in-helper.js';
import { cases as noComputedExpectedValueCases } from './cases/no-computed-expected-value.js';
import { cases as noConsoleInTestCases } from './cases/no-console-in-test.js';
import { cases as noControlFlowInHelperCases } from './cases/no-control-flow-in-helper.js';
import { cases as noControlFlowInTestCases } from './cases/no-control-flow-in-test.js';
import { cases as noCopiedHelperCases } from './cases/no-copied-helper.js';
import { cases as noDuplicateTestBodyCases } from './cases/no-duplicate-test-body.js';
import { cases as noEnvironmentInTestCases } from './cases/no-env-in-test.js';
import { cases as noFixedSleepCases } from './cases/no-fixed-sleep.js';
import { cases as noFixedSleepInHelperCases } from './cases/no-fixed-sleep-in-helper.js';
import { cases as noFocusedTestCases } from './cases/no-focused-test.js';
import { cases as noFoldedComparisonCases } from './cases/no-folded-comparison.js';
import { cases as heldReadCases } from './cases/no-held-read.js';
import { cases as noImportedExpectedValueCases } from './cases/no-imported-expected-value.js';
import { cases as namedValueCases } from './cases/no-named-expected-value.js';
import { cases as noNetworkInTestCases } from './cases/no-network-in-test.js';
import { cases as noOneTimeReadAssertionCases } from './cases/no-one-time-read-assertion.js';
import { cases as ownMockCases } from './cases/no-own-module-mock.js';
import { cases as noReassignedLetInTestCases } from './cases/no-reassigned-let-in-test.js';
import { cases as noSameNameHelperCases } from './cases/no-same-name-helper.js';
import { cases as noSharedStateCases } from './cases/no-shared-state.js';
import { cases as noUnawaitedAsyncAssertionCases } from './cases/no-unawaited-async-assertion.js';
import { cases as noUnrestoredFakeCases } from './cases/no-unrestored-fake.js';
import { cases as noWeakAssertionCases } from './cases/no-weak-assertion.js';
import { cases as requireAssertionCases } from './cases/require-assertion.js';

/**
 * The examples of each writing-tests rule. Each `after` must pass every rule of the config, not only its own.
 * The check uses `writing-tests-info`, because only that config holds every writing-tests rule.
 */
const CASES_BY_RULE = {
    'max-test-lines': maxTestLinesCases,
    'no-ambient-input': noAmbientInputCases,
    'no-ambient-input-in-helper': noAmbientInputInHelperCases,
    'no-computed-expected-value': noComputedExpectedValueCases,
    'no-console-in-test': noConsoleInTestCases,
    'no-control-flow-in-helper': noControlFlowInHelperCases,
    'no-control-flow-in-test': noControlFlowInTestCases,
    'no-copied-helper': noCopiedHelperCases,
    'no-duplicate-test-body': noDuplicateTestBodyCases,
    'no-env-in-test': noEnvironmentInTestCases,
    'no-fixed-sleep': noFixedSleepCases,
    'no-fixed-sleep-in-helper': noFixedSleepInHelperCases,
    'no-focused-test': noFocusedTestCases,
    'no-folded-comparison': noFoldedComparisonCases,
    'no-held-read': heldReadCases,
    'no-imported-expected-value': noImportedExpectedValueCases,
    'no-named-expected-value': namedValueCases,
    'no-network-in-test': noNetworkInTestCases,
    'no-one-time-read-assertion': noOneTimeReadAssertionCases,
    'no-own-module-mock': ownMockCases,
    'no-reassigned-let-in-test': noReassignedLetInTestCases,
    'no-same-name-helper': noSameNameHelperCases,
    'no-shared-state': noSharedStateCases,
    'no-unawaited-async-assertion': noUnawaitedAsyncAssertionCases,
    'no-unrestored-fake': noUnrestoredFakeCases,
    'no-weak-assertion': noWeakAssertionCases,
    'require-assertion': requireAssertionCases,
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
