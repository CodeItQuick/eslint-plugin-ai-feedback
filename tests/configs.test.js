import { it } from 'node:test';
import assert from 'node:assert/strict';
import plugin from '../index.js';

it('code-density turns on max-expression-depth and no-chained-array-method as warnings', () => {
    assert.deepEqual(plugin.configs['code-density'].rules, {
        'ai-feedback/max-expression-depth': 'warn',
        'ai-feedback/no-chained-array-method': 'warn',
    });
});

it('code-density registers the plugin under the ai-feedback prefix', () => {
    assert.equal(plugin.configs['code-density'].plugins['ai-feedback'], plugin);
});
