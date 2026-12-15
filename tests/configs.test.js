import { it } from 'node:test';
import assert from 'node:assert/strict';
import plugin from '../index.js';

it('readability turns on max-expression-depth, name-before-use, no-chained-array-method and curly as warnings', () => {
    assert.deepEqual(plugin.configs['readability'].rules, {
        'ai-feedback/readability/max-expression-depth': 'warn',
        'ai-feedback/readability/name-before-use': 'warn',
        'ai-feedback/readability/no-chained-array-method': 'warn',
        curly: ['warn', 'all'],
    });
});

it('readability registers the plugin under the ai-feedback prefix', () => {
    assert.equal(plugin.configs['readability'].plugins['ai-feedback'], plugin);
});
