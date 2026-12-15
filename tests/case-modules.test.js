import { it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import plugin from '../index.js';
import { isPluginId } from './support/afters.js';

/*
 * The afters checks read the rules of their configs. This test reads the rules of the plugin, so a rule that is in no
 * config still needs a case module. The plugin defines more rules than rules/ has files: a factory file exports a
 * second rule as `inHelper`, so the folder is not the list.
 */

const ids = Object.keys(plugin.rules);
const configs = [plugin.configs.readability, plugin.configs['writing-tests-info']];
const PREFIX = 'ai-feedback/';
const here = import.meta.url;

/** `readability/name-before-use` for the config ID `ai-feedback/readability/name-before-use`. */
const pluginId = configId => configId.replace(PREFIX, '');

/** The plugin rule IDs of a config, in the form of `plugin.rules`. */
function idsOf(config) {
    const configIds = Object.keys(config.rules);
    const ownIds = configIds.filter(isPluginId);
    const pluginIds = ownIds.map(pluginId);
    return pluginIds;
}

/** True if `tests/cases/<rule>.js` is missing for the rule ID. */
function isMissingCases(id) {
    const [, name] = id.split('/', 2);
    const path = `cases/${name}.js`;
    const url = new URL(path, here);
    const isFound = existsSync(url);
    return !isFound;
}

it('has a case module for every rule of the plugin', () => {
    const missing = ids.filter(isMissingCases);
    assert.deepEqual(missing, []);
});

it('checks the afters of every rule of the plugin in one config', () => {
    const configured = configs.flatMap(idsOf);
    const covered = new Set(configured);
    const all = new Set(ids);
    assert.deepEqual(covered, all);
});
