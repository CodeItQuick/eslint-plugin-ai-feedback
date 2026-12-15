import { runRule, afterCase, beforeCase } from './support/rule-tester.js';
import { cases } from './cases/no-ambient-input-in-helper.js';

const valid = [
    ...cases.map(afterCase),
    'it("x", () => { expect(Date.now()).toBe(0); });',
    'const NOW = Date.now();',
];

const invalid = [
    ...cases.map(beforeCase),
    { code: 'const stamp = () => new Date();', errors: [{ messageId: 'clock' }] },
    { code: 'beforeEach(() => { seed = Math.random(); });', errors: [{ messageId: 'random' }] },
];

runRule('writing-tests/no-ambient-input-in-helper', { valid, invalid });
