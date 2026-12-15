import { it } from 'node:test';
import assert from 'node:assert/strict';
import plugin from '../index.js';
import { checkAfters, isPluginId, shortId } from './support/afters.js';
import { cases as depthCases } from './cases/max-expression-depth.js';
import { cases as nameCases } from './cases/name-before-use.js';
import { cases as chainCases } from './cases/no-chained-array-method.js';

/** The examples of each readability rule. Each `after` must pass every rule of the config, not only its own. */
const CASES_BY_RULE = {
    'max-expression-depth': depthCases,
    'name-before-use': nameCases,
    'no-chained-array-method': chainCases,
};

const { rules } = plugin.configs.readability;

it('reads the cases of every plugin rule in the readability config', () => {
    const ids = Object.keys(rules);
    const pluginIds = ids.filter(isPluginId);
    const shortIds = pluginIds.map(shortId);
    const configured = new Set(shortIds);
    const ruleNames = Object.keys(CASES_BY_RULE);
    const covered = new Set(ruleNames);
    assert.deepEqual(configured, covered);
});

checkAfters('readability', rules, CASES_BY_RULE);
