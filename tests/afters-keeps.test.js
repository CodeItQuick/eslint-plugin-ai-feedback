import { it } from 'node:test';
import assert from 'node:assert/strict';
import { unaccounted } from './support/afters.js';

const LOOP = { rule: 'no-control-flow-in-helper', text: 'for in a test-file helper' };
const WEAK = { rule: 'no-weak-assertion', text: 'toBeGreaterThan(0) passes for almost any value' };
const KEEP_LOOP = { rule: 'no-control-flow-in-helper', reason: 'The loop only drives the game.' };

it('accounts for a finding that the example keeps', () => {
    const result = unaccounted([LOOP], [KEEP_LOOP]);
    assert.deepEqual(result, { unlisted: [], stale: [] });
});

it('reports a finding that the example does not keep', () => {
    const result = unaccounted([LOOP, WEAK], [KEEP_LOOP]);
    assert.deepEqual(result, { unlisted: [WEAK], stale: [] });
});

it('reports a kept rule that gives no finding', () => {
    const result = unaccounted([], [KEEP_LOOP]);
    assert.deepEqual(result, { unlisted: [], stale: ['no-control-flow-in-helper'] });
});

it('lets one keep account for one finding only', () => {
    const result = unaccounted([LOOP, LOOP], [KEEP_LOOP]);
    assert.deepEqual(result, { unlisted: [LOOP], stale: [] });
});
